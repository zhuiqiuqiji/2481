import { useRef, useEffect, useCallback } from 'react'
import { useGameStore } from '@/store/gameStore'
import {
  Stone,
  Particle,
  Trail,
  STONE_RADIUS,
  DELIVERY_X,
  DELIVERY_Y,
  HOG_LINE_Y,
  BACK_LINE_Y,
  RINK_W,
  MAX_SPEED,
  STONES_PER_TEAM,
  createStone,
  updatePhysics,
  isAnyStoneMoving,
} from '@/utils/physics'
import {
  RenderContext,
  computeTransform,
  canvasToGame,
  drawRink,
  drawLines,
  drawHouse,
  drawStones,
  drawAimingUI,
  drawTrails,
  drawParticles,
  drawSweepZone,
  drawDeliveryStone,
  spawnLaunchParticles,
  spawnSweepParticles,
  spawnCollisionParticles,
} from '@/utils/renderer'
import { calculateScores } from '@/utils/scoring'

interface DragState {
  active: boolean
  startX: number
  startY: number
  currentX: number
  currentY: number
}

interface InternalState {
  stones: Stone[]
  particles: Particle[]
  trails: Trail[]
  drag: DragState
  isSweeping: boolean
  sweepIntensity: number
  sweepTouchX: number
  sweepTouchY: number
  lastSweepX: number
  lastSweepY: number
  settled: boolean
  stoneIndex: number
  collisionCooldown: Map<string, number>
  lastThrownId: string | null
  settleTimeoutId: number | null
}

function createInternalState(): InternalState {
  return {
    stones: [],
    particles: [],
    trails: [],
    drag: { active: false, startX: 0, startY: 0, currentX: 0, currentY: 0 },
    isSweeping: false,
    sweepIntensity: 0,
    sweepTouchX: 0,
    sweepTouchY: 0,
    lastSweepX: 0,
    lastSweepY: 0,
    settled: false,
    stoneIndex: 0,
    collisionCooldown: new Map(),
    lastThrownId: null,
    settleTimeoutId: null,
  }
}

export default function GameCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const stateRef = useRef<InternalState>(createInternalState())
  const animRef = useRef<number>(0)
  const rcRef = useRef<RenderContext | null>(null)

  const resetKey = useGameStore((s) => s.resetKey)

  useEffect(() => {
    const st = stateRef.current
    if (st.settleTimeoutId !== null) {
      clearTimeout(st.settleTimeoutId)
      st.settleTimeoutId = null
    }
    stateRef.current = createInternalState()
  }, [resetKey])

  const computeRc = useCallback((canvas: HTMLCanvasElement) => {
    const rect = canvas.getBoundingClientRect()
    const dpr = window.devicePixelRatio || 1
    canvas.width = rect.width * dpr
    canvas.height = rect.height * dpr
    const ctx = canvas.getContext('2d')!
    ctx.scale(dpr, dpr)
    const { scale, offsetX, offsetY } = computeTransform(rect.width, rect.height)
    rcRef.current = { ctx, scale, offsetX, offsetY, canvasW: rect.width, canvasH: rect.height }
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current!
    computeRc(canvas)
    const handleResize = () => computeRc(canvas)
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [computeRc])

  const getTouchPos = useCallback((e: TouchEvent | React.TouchEvent) => {
    const canvas = canvasRef.current!
    const rect = canvas.getBoundingClientRect()
    const touch = e.touches[0] || e.changedTouches[0]
    return { x: touch.clientX - rect.left, y: touch.clientY - rect.top }
  }, [])

  const getMousePos = useCallback((e: MouseEvent | React.MouseEvent) => {
    const canvas = canvasRef.current!
    const rect = canvas.getBoundingClientRect()
    return { x: e.clientX - rect.left, y: e.clientY - rect.top }
  }, [])

  const handleStart = useCallback((cx: number, cy: number) => {
    const st = stateRef.current
    const rc = rcRef.current
    if (!rc) return
    const { phase, currentTeam } = useGameStore.getState()
    if (phase === 'gameover') return

    if (phase === 'aiming') {
      const gp = canvasToGame(cx, cy, rc)
      const dx = gp.x - DELIVERY_X
      const dy = gp.y - DELIVERY_Y
      if (Math.sqrt(dx * dx + dy * dy) < STONE_RADIUS * 6) {
        st.drag = {
          active: true,
          startX: DELIVERY_X,
          startY: DELIVERY_Y,
          currentX: gp.x,
          currentY: gp.y,
        }
      }
    } else if (phase === 'sliding') {
      st.isSweeping = true
      st.sweepIntensity = 0
      st.sweepTouchX = cx
      st.sweepTouchY = cy
      st.lastSweepX = cx
      st.lastSweepY = cy
    }
  }, [])

  const handleMove = useCallback((cx: number, cy: number) => {
    const st = stateRef.current
    const rc = rcRef.current
    if (!rc) return
    const { phase } = useGameStore.getState()

    if (phase === 'aiming' && st.drag.active) {
      const gp = canvasToGame(cx, cy, rc)
      st.drag.currentX = gp.x
      st.drag.currentY = gp.y
    } else if (phase === 'sliding' && st.isSweeping) {
      const dx = cx - st.lastSweepX
      const dy = cy - st.lastSweepY
      const moveDist = Math.sqrt(dx * dx + dy * dy)
      st.sweepIntensity = Math.min(moveDist / 15, 1)
      st.lastSweepX = cx
      st.lastSweepY = cy
      st.sweepTouchX = cx
      st.sweepTouchY = cy
    }
  }, [])

  const handleEnd = useCallback(() => {
    const st = stateRef.current
    const rc = rcRef.current
    if (!rc) return
    const { phase, currentTeam } = useGameStore.getState()

    if (phase === 'aiming' && st.drag.active) {
      st.drag.active = false
      const dx = st.drag.currentX - st.drag.startX
      const dy = st.drag.currentY - st.drag.startY
      const dist = Math.sqrt(dx * dx + dy * dy)

      if (dist > 8) {
        if (st.settleTimeoutId !== null) {
          clearTimeout(st.settleTimeoutId)
          st.settleTimeoutId = null
        }

        const power = Math.min(dist / 130, 1)
        const speed = power * MAX_SPEED
        const nx = dx / dist
        const ny = dy / dist
        const vx = -nx * speed
        const vy = -ny * speed

        const stone = createStone(currentTeam, st.stoneIndex)
        stone.x = DELIVERY_X
        stone.y = DELIVERY_Y
        stone.vx = vx
        stone.vy = vy

        st.lastThrownId = stone.id
        st.stones.push(stone)
        st.stoneIndex++
        st.particles.push(...spawnLaunchParticles(stone.x, stone.y, stone.team))
        st.settled = false

        useGameStore.getState().useStone()
        useGameStore.getState().setPhase('sliding')
        useGameStore.getState().setTip('快速摩擦屏幕擦冰！')
      }
    } else if (phase === 'sliding') {
      st.isSweeping = false
      st.sweepIntensity = 0
    }
  }, [])

  const onTouchStart = useCallback(
    (e: React.TouchEvent) => {
      e.preventDefault()
      const pos = getTouchPos(e)
      handleStart(pos.x, pos.y)
    },
    [getTouchPos, handleStart]
  )

  const onTouchMove = useCallback(
    (e: React.TouchEvent) => {
      e.preventDefault()
      const pos = getTouchPos(e)
      handleMove(pos.x, pos.y)
    },
    [getTouchPos, handleMove]
  )

  const onTouchEnd = useCallback(
    (e: React.TouchEvent) => {
      e.preventDefault()
      handleEnd()
    },
    [handleEnd]
  )

  const onMouseDown = useCallback(
    (e: React.MouseEvent) => {
      const pos = getMousePos(e)
      handleStart(pos.x, pos.y)
    },
    [getMousePos, handleStart]
  )

  const onMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (e.buttons > 0) {
        const pos = getMousePos(e)
        handleMove(pos.x, pos.y)
      }
    },
    [getMousePos, handleMove]
  )

  const onMouseUp = useCallback(() => {
    handleEnd()
  }, [handleEnd])

  useEffect(() => {
    const loop = () => {
      update()
      render()
      animRef.current = requestAnimationFrame(loop)
    }
    animRef.current = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(animRef.current)
  }, [])

  function update() {
    const st = stateRef.current
    const { phase } = useGameStore.getState()

    st.particles = st.particles
      .map((p) => ({
        ...p,
        x: p.x + p.vx,
        y: p.y + p.vy,
        life: p.life - 1,
        vy: p.vy + 0.02,
      }))
      .filter((p) => p.life > 0)

    st.trails = st.trails
      .map((t) => ({ ...t, life: t.life - 1 }))
      .filter((t) => t.life > 0)

    for (const [key, val] of st.collisionCooldown) {
      if (val > 0) st.collisionCooldown.set(key, val - 1)
      else st.collisionCooldown.delete(key)
    }

    if (phase !== 'sliding') return

    if (st.isSweeping && st.sweepIntensity > 0.1) {
      const rc = rcRef.current!
      const gp = canvasToGame(st.sweepTouchX, st.sweepTouchY, rc)
      st.particles.push(...spawnSweepParticles(gp.x, gp.y))
    }

    for (const s of st.stones) {
      const speed = Math.sqrt(s.vx * s.vx + s.vy * s.vy)
      if (speed > 0.5) {
        st.trails.push({ x: s.x, y: s.y, life: 30, team: s.team })
      }
    }

    st.stones = updatePhysics(st.stones, st.isSweeping, () => {})

    for (let i = 0; i < st.stones.length; i++) {
      for (let j = i + 1; j < st.stones.length; j++) {
        const a = st.stones[i]
        const b = st.stones[j]
        const dx = b.x - a.x
        const dy = b.y - a.y
        const dist = Math.sqrt(dx * dx + dy * dy)
        const pairKey = `${a.id}-${b.id}`
        if (dist < STONE_RADIUS * 2.1 && dist > 0 && !st.collisionCooldown.has(pairKey)) {
          const midX = (a.x + b.x) / 2
          const midY = (a.y + b.y) / 2
          st.particles.push(...spawnCollisionParticles(midX, midY))
          st.collisionCooldown.set(pairKey, 15)
        }
      }
    }

    if (!isAnyStoneMoving(st.stones) && !st.settled) {
      st.settled = true
      if (st.settleTimeoutId !== null) {
        clearTimeout(st.settleTimeoutId)
      }
      st.settleTimeoutId = window.setTimeout(() => {
        st.settleTimeoutId = null
        settleTurn()
      }, 500)
    }
  }

  function settleTurn() {
    const st = stateRef.current
    const store = useGameStore.getState()
    if (store.phase !== 'sliding') return

    const lastId = st.lastThrownId
    st.stones = st.stones.filter((s) => {
      const outOfBounds =
        s.y < BACK_LINE_Y ||
        s.y > DELIVERY_Y + 20 ||
        s.x < -STONE_RADIUS * 3 ||
        s.x > RINK_W + STONE_RADIUS * 3
      const hogViolation = s.id === lastId && s.y > HOG_LINE_Y
      return !outOfBounds && !hogViolation
    })

    const totalUsed = STONES_PER_TEAM * 2 - (store.redRemaining + store.yellowRemaining)

    if (totalUsed >= STONES_PER_TEAM * 2) {
      const { red, yellow } = calculateScores(st.stones)
      store.setFinalStones(st.stones.map((s) => ({ ...s, vx: 0, vy: 0 })))
      store.setScores(red, yellow)
      store.setPhase('gameover')
      store.setTip('')
      return
    }

    store.nextTurn()
    store.setPhase('aiming')
    store.setTip('向后拖拽冰壶发射')
  }

  function render() {
    const rc = rcRef.current
    if (!rc) return
    const st = stateRef.current
    const { phase, currentTeam } = useGameStore.getState()
    const { ctx, canvasW, canvasH } = rc

    ctx.clearRect(0, 0, canvasW, canvasH)

    const bgGrad = ctx.createLinearGradient(0, 0, 0, canvasH)
    bgGrad.addColorStop(0, '#0B1929')
    bgGrad.addColorStop(0.5, '#132F4C')
    bgGrad.addColorStop(1, '#0B1929')
    ctx.fillStyle = bgGrad
    ctx.fillRect(0, 0, canvasW, canvasH)

    drawRink(rc)
    drawLines(rc)
    drawHouse(rc)
    drawTrails(rc, st.trails)

    if (phase === 'aiming' && !st.drag.active) {
      drawDeliveryStone(rc, currentTeam)
    }

    drawStones(rc, st.stones)

    if (phase === 'aiming' && st.drag.active) {
      drawAimingUI(
        rc,
        st.drag.startX,
        st.drag.startY,
        st.drag.currentX,
        st.drag.currentY,
        currentTeam
      )
    }

    if (phase === 'sliding' && st.isSweeping) {
      drawSweepZone(rc, st.sweepIntensity)
    }

    drawParticles(rc, st.particles)
  }

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full touch-none"
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      onMouseDown={onMouseDown}
      onMouseMove={onMouseMove}
      onMouseUp={onMouseUp}
      style={{ touchAction: 'none' }}
    />
  )
}
