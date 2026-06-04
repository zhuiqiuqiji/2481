import {
  Stone,
  Particle,
  Trail,
  Team,
  RINK_W,
  RINK_H,
  HOUSE_X,
  HOUSE_Y,
  HOUSE_RADII,
  STONE_RADIUS,
  DELIVERY_X,
  DELIVERY_Y,
  HOG_LINE_Y,
  BACK_LINE_Y,
  TEAM_COLORS,
} from './physics'

const HOUSE_COLORS = ['#3B82F6', '#F8FAFC', '#EF4444', '#F8FAFC']

export interface RenderContext {
  ctx: CanvasRenderingContext2D
  scale: number
  offsetX: number
  offsetY: number
  canvasW: number
  canvasH: number
}

function gx(rc: RenderContext, x: number): number {
  return x * rc.scale + rc.offsetX
}
function gy(rc: RenderContext, y: number): number {
  return y * rc.scale + rc.offsetY
}
function gs(rc: RenderContext, s: number): number {
  return s * rc.scale
}

export function computeTransform(canvasW: number, canvasH: number): {
  scale: number
  offsetX: number
  offsetY: number
} {
  const padX = 16
  const padTop = 80
  const padBot = 20
  const availW = canvasW - padX * 2
  const availH = canvasH - padTop - padBot
  const scale = Math.min(availW / RINK_W, availH / RINK_H)
  const offsetX = (canvasW - RINK_W * scale) / 2
  const offsetY = padTop + (availH - RINK_H * scale) / 2
  return { scale, offsetX, offsetY }
}

export function canvasToGame(
  cx: number,
  cy: number,
  rc: RenderContext
): { x: number; y: number } {
  return {
    x: (cx - rc.offsetX) / rc.scale,
    y: (cy - rc.offsetY) / rc.scale,
  }
}

export function drawRink(rc: RenderContext) {
  const { ctx } = rc
  const x0 = gx(rc, -6)
  const y0 = gy(rc, -6)
  const w = gs(rc, RINK_W + 12)
  const h = gs(rc, RINK_H + 12)
  const r = gs(rc, 8)

  ctx.save()
  const shadow = ctx.createLinearGradient(x0, y0, x0, y0 + h)
  shadow.addColorStop(0, 'rgba(0,0,0,0.15)')
  shadow.addColorStop(1, 'rgba(0,0,0,0.05)')
  ctx.fillStyle = shadow
  roundRect(ctx, x0 + 3, y0 + 3, w, h, r)
  ctx.fill()
  ctx.restore()

  ctx.save()
  const grad = ctx.createLinearGradient(x0, y0, x0, y0 + h)
  grad.addColorStop(0, '#C8E2F0')
  grad.addColorStop(0.3, '#D6ECF7')
  grad.addColorStop(0.7, '#E2F0FA')
  grad.addColorStop(1, '#EAF5FC')
  ctx.fillStyle = grad
  roundRect(ctx, x0, y0, w, h, r)
  ctx.fill()
  ctx.restore()

  ctx.save()
  ctx.strokeStyle = '#1A3A4A'
  ctx.lineWidth = gs(rc, 2)
  roundRect(ctx, x0, y0, w, h, r)
  ctx.stroke()
  ctx.restore()

  drawIceTexture(rc)
}

function drawIceTexture(rc: RenderContext) {
  const { ctx } = rc
  ctx.save()
  ctx.globalAlpha = 0.06
  ctx.strokeStyle = '#6BA3C7'
  ctx.lineWidth = 0.5
  for (let y = 0; y < RINK_H; y += 8) {
    ctx.beginPath()
    ctx.moveTo(gx(rc, 0), gy(rc, y))
    ctx.lineTo(gx(rc, RINK_W), gy(rc, y))
    ctx.stroke()
  }
  ctx.restore()
}

export function drawLines(rc: RenderContext) {
  const { ctx } = rc
  ctx.save()

  ctx.strokeStyle = 'rgba(255,255,255,0.5)'
  ctx.lineWidth = gs(rc, 0.8)
  ctx.setLineDash([gs(rc, 4), gs(rc, 4)])

  ctx.beginPath()
  ctx.moveTo(gx(rc, RINK_W / 2), gy(rc, BACK_LINE_Y))
  ctx.lineTo(gx(rc, RINK_W / 2), gy(rc, DELIVERY_Y + 20))
  ctx.stroke()

  ctx.setLineDash([])
  ctx.strokeStyle = 'rgba(255,255,255,0.7)'
  ctx.lineWidth = gs(rc, 1.2)
  ctx.beginPath()
  ctx.moveTo(gx(rc, 4), gy(rc, HOG_LINE_Y))
  ctx.lineTo(gx(rc, RINK_W - 4), gy(rc, HOG_LINE_Y))
  ctx.stroke()

  ctx.strokeStyle = 'rgba(255,255,255,0.4)'
  ctx.lineWidth = gs(rc, 0.6)
  ctx.beginPath()
  ctx.moveTo(gx(rc, 4), gy(rc, BACK_LINE_Y))
  ctx.lineTo(gx(rc, RINK_W - 4), gy(rc, BACK_LINE_Y))
  ctx.stroke()

  ctx.restore()
}

export function drawHouse(rc: RenderContext) {
  const { ctx } = rc
  const cx = gx(rc, HOUSE_X)
  const cy = gy(rc, HOUSE_Y)

  ctx.save()
  for (let i = HOUSE_RADII.length - 1; i >= 0; i--) {
    const r = gs(rc, HOUSE_RADII[i])
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.fillStyle = HOUSE_COLORS[i]
    ctx.globalAlpha = 0.75
    ctx.fill()
    ctx.strokeStyle = 'rgba(0,0,0,0.12)'
    ctx.lineWidth = gs(rc, 0.5)
    ctx.globalAlpha = 0.5
    ctx.stroke()
  }

  ctx.globalAlpha = 0.9
  ctx.beginPath()
  ctx.arc(cx, cy, gs(rc, 3), 0, Math.PI * 2)
  ctx.fillStyle = '#1E3A5F'
  ctx.fill()
  ctx.restore()
}

export function drawStones(rc: RenderContext, stones: Stone[]) {
  for (const s of stones) {
    drawStone(rc, s)
  }
}

function drawStone(rc: RenderContext, s: Stone) {
  const { ctx } = rc
  const cx = gx(rc, s.x)
  const cy = gy(rc, s.y)
  const r = gs(rc, STONE_RADIUS)
  const colors = TEAM_COLORS[s.team]

  ctx.save()
  ctx.beginPath()
  ctx.arc(cx, cy + gs(rc, 1.5), r, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(0,0,0,0.18)'
  ctx.fill()

  const stoneGrad = ctx.createRadialGradient(
    cx - r * 0.3,
    cy - r * 0.3,
    0,
    cx,
    cy,
    r
  )
  stoneGrad.addColorStop(0, colors.light)
  stoneGrad.addColorStop(0.6, colors.main)
  stoneGrad.addColorStop(1, colors.dark)
  ctx.beginPath()
  ctx.arc(cx, cy, r, 0, Math.PI * 2)
  ctx.fillStyle = stoneGrad
  ctx.fill()

  ctx.beginPath()
  ctx.arc(cx, cy, r, 0, Math.PI * 2)
  ctx.strokeStyle = colors.dark
  ctx.lineWidth = gs(rc, 0.8)
  ctx.stroke()

  ctx.beginPath()
  ctx.arc(cx, cy, r * 0.5, Math.PI * 0.8, Math.PI * 2.2)
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'
  ctx.lineWidth = gs(rc, 1.2)
  ctx.stroke()

  ctx.beginPath()
  ctx.arc(cx - r * 0.15, cy - r * 0.2, r * 0.2, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(255,255,255,0.25)'
  ctx.fill()
  ctx.restore()
}

export function drawAimingUI(
  rc: RenderContext,
  dragStartX: number,
  dragStartY: number,
  dragCurrentX: number,
  dragCurrentY: number,
  team: Team
) {
  const { ctx } = rc
  const sx = gx(rc, dragStartX)
  const sy = gy(rc, dragStartY)
  const cx = gx(rc, dragCurrentX)
  const cy = gy(rc, dragCurrentY)
  const dx = cx - sx
  const dy = cy - sy
  const dist = Math.sqrt(dx * dx + dy * dy)

  if (dist < 5) return

  const power = Math.min(dist / gs(rc, 130), 1)
  const launchX = sx - dx
  const launchY = sy - dy

  ctx.save()
  ctx.setLineDash([gs(rc, 3), gs(rc, 3)])
  ctx.strokeStyle = 'rgba(255,255,255,0.6)'
  ctx.lineWidth = gs(rc, 1.5)
  ctx.beginPath()
  ctx.moveTo(sx, sy)
  ctx.lineTo(launchX, launchY)
  ctx.stroke()
  ctx.setLineDash([])

  const angle = Math.atan2(launchY - sy, launchX - sx)
  const arrowLen = gs(rc, 8)
  ctx.beginPath()
  ctx.moveTo(launchX, launchY)
  ctx.lineTo(
    launchX - arrowLen * Math.cos(angle - 0.4),
    launchY - arrowLen * Math.sin(angle - 0.4)
  )
  ctx.moveTo(launchX, launchY)
  ctx.lineTo(
    launchX - arrowLen * Math.cos(angle + 0.4),
    launchY - arrowLen * Math.sin(angle + 0.4)
  )
  ctx.strokeStyle = 'rgba(255,255,255,0.8)'
  ctx.lineWidth = gs(rc, 2)
  ctx.stroke()

  const barX = gx(rc, RINK_W) + gs(rc, 10)
  const barY = gy(rc, DELIVERY_Y - 100)
  const barW = gs(rc, 10)
  const barH = gs(rc, 100)
  const grad = ctx.createLinearGradient(barX, barY + barH, barX, barY)
  grad.addColorStop(0, '#22C55E')
  grad.addColorStop(0.5, '#EAB308')
  grad.addColorStop(1, '#EF4444')
  ctx.fillStyle = 'rgba(0,0,0,0.3)'
  roundRect(ctx, barX, barY, barW, barH, gs(rc, 3))
  ctx.fill()

  ctx.save()
  ctx.beginPath()
  roundRect(ctx, barX, barY, barW, barH, gs(rc, 3))
  ctx.clip()
  const fillH = barH * power
  ctx.fillStyle = grad
  ctx.fillRect(barX, barY + barH - fillH, barW, fillH)
  ctx.restore()

  ctx.strokeStyle = 'rgba(255,255,255,0.4)'
  ctx.lineWidth = 1
  roundRect(ctx, barX, barY, barW, barH, gs(rc, 3))
  ctx.stroke()

  ctx.fillStyle = 'rgba(255,255,255,0.7)'
  ctx.font = `bold ${gs(rc, 8)}px sans-serif`
  ctx.textAlign = 'center'
  ctx.fillText(`${Math.round(power * 100)}%`, barX + barW / 2, barY - gs(rc, 4))

  ctx.restore()
}

export function drawTrails(rc: RenderContext, trails: Trail[]) {
  const { ctx } = rc
  ctx.save()
  for (const t of trails) {
    const alpha = (t.life / 30) * 0.15
    ctx.beginPath()
    ctx.arc(gx(rc, t.x), gy(rc, t.y), gs(rc, 1.5), 0, Math.PI * 2)
    ctx.fillStyle =
      t.team === 'red'
        ? `rgba(220,38,38,${alpha})`
        : `rgba(245,158,11,${alpha})`
    ctx.fill()
  }
  ctx.restore()
}

export function drawParticles(rc: RenderContext, particles: Particle[]) {
  const { ctx } = rc
  ctx.save()
  for (const p of particles) {
    const alpha = p.life / p.maxLife
    ctx.beginPath()
    ctx.arc(gx(rc, p.x), gy(rc, p.y), gs(rc, p.size), 0, Math.PI * 2)
    ctx.fillStyle = p.color.replace('1)', `${alpha})`)
    ctx.fill()
  }
  ctx.restore()
}

export function drawSweepZone(rc: RenderContext, intensity: number) {
  const { ctx } = rc
  ctx.save()
  ctx.globalAlpha = 0.1 + intensity * 0.15
  const y0 = gy(rc, DELIVERY_Y)
  const grad = ctx.createLinearGradient(0, y0, 0, gy(rc, RINK_H + 20))
  grad.addColorStop(0, 'rgba(255,255,255,0)')
  grad.addColorStop(1, 'rgba(173,216,255,0.5)')
  ctx.fillStyle = grad
  ctx.fillRect(gx(rc, -6), y0, gs(rc, RINK_W + 12), gy(rc, RINK_H + 20) - y0)
  ctx.restore()
}

export function drawDeliveryStone(rc: RenderContext, team: Team) {
  const stone: Stone = {
    id: 'preview',
    team,
    x: DELIVERY_X,
    y: DELIVERY_Y,
    vx: 0,
    vy: 0,
    curl: 0,
  }
  drawStone(rc, stone)

  const { ctx } = rc
  ctx.save()
  ctx.globalAlpha = 0.3 + 0.2 * Math.sin(Date.now() / 300)
  ctx.beginPath()
  ctx.arc(gx(rc, DELIVERY_X), gy(rc, DELIVERY_Y), gs(rc, STONE_RADIUS + 4), 0, Math.PI * 2)
  ctx.strokeStyle = TEAM_COLORS[team].main
  ctx.lineWidth = gs(rc, 1.5)
  ctx.setLineDash([gs(rc, 3), gs(rc, 3)])
  ctx.stroke()
  ctx.restore()
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}

export function spawnLaunchParticles(x: number, y: number, team: Team): Particle[] {
  const particles: Particle[] = []
  for (let i = 0; i < 12; i++) {
    const angle = Math.random() * Math.PI * 2
    const speed = 0.3 + Math.random() * 1.2
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed + 0.5,
      life: 20 + Math.random() * 15,
      maxLife: 35,
      color: team === 'red' ? 'rgba(220,38,38,1)' : 'rgba(245,158,11,1)',
      size: 1 + Math.random() * 1.5,
    })
  }
  return particles
}

export function spawnSweepParticles(x: number, y: number): Particle[] {
  const particles: Particle[] = []
  for (let i = 0; i < 3; i++) {
    particles.push({
      x: x + (Math.random() - 0.5) * 10,
      y: y + (Math.random() - 0.5) * 10,
      vx: (Math.random() - 0.5) * 0.8,
      vy: -0.3 - Math.random() * 0.5,
      life: 15 + Math.random() * 10,
      maxLife: 25,
      color: 'rgba(200,230,255,1)',
      size: 0.8 + Math.random() * 1,
    })
  }
  return particles
}

export function spawnCollisionParticles(x: number, y: number): Particle[] {
  const particles: Particle[] = []
  for (let i = 0; i < 8; i++) {
    const angle = Math.random() * Math.PI * 2
    const speed = 0.5 + Math.random() * 1.5
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 15 + Math.random() * 10,
      maxLife: 25,
      color: 'rgba(255,255,255,1)',
      size: 1 + Math.random() * 1.5,
    })
  }
  return particles
}
