export type Team = 'red' | 'yellow'

export const RINK_W = 160
export const RINK_H = 500
export const HOUSE_X = RINK_W / 2
export const HOUSE_Y = 90
export const HOUSE_RADII = [14, 28, 42, 56]
export const STONE_RADIUS = 6.5
export const DELIVERY_X = RINK_W / 2
export const DELIVERY_Y = 430
export const HOG_LINE_Y = 160
export const BACK_LINE_Y = 36
export const MAX_SPEED = 11
export const FRICTION = 0.988
export const SWEEP_FRICTION = 0.994
export const CURL_STRENGTH = 0.014
export const STOP_THRESHOLD = 0.1
export const COLLISION_BOUNCE = 0.72
export const MAX_DRAG = 130
export const STONES_PER_TEAM = 8

export const TEAM_COLORS: Record<Team, { main: string; dark: string; light: string }> = {
  red: { main: '#DC2626', dark: '#991B1B', light: '#FCA5A5' },
  yellow: { main: '#F59E0B', dark: '#B45309', light: '#FCD34D' },
}

export interface Stone {
  id: string
  team: Team
  x: number
  y: number
  vx: number
  vy: number
  curl: number
}

export interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  maxLife: number
  color: string
  size: number
}

export interface Trail {
  x: number
  y: number
  life: number
  team: Team
}

export function createStone(team: Team, index: number): Stone {
  return {
    id: `${team}-${index}`,
    team,
    x: DELIVERY_X,
    y: DELIVERY_Y,
    vx: 0,
    vy: 0,
    curl: (Math.random() - 0.5) * 2 * CURL_STRENGTH,
  }
}

export function updatePhysics(
  stones: Stone[],
  isSweeping: boolean,
  onStoneStop: (id: string, outOfBounds: boolean) => void
): Stone[] {
  const updated = stones.map((s) => ({ ...s }))
  const movingIds = new Set<string>()

  for (const s of updated) {
    const speed = Math.sqrt(s.vx * s.vx + s.vy * s.vy)
    if (speed < STOP_THRESHOLD) {
      if (speed > 0.001) {
        s.vx = 0
        s.vy = 0
      }
      continue
    }

    movingIds.add(s.id)

    const friction = isSweeping && speed > 0.5
      ? SWEEP_FRICTION
      : FRICTION

    s.vx *= friction
    s.vy *= friction

    if (speed > 0.5) {
      const curlMult = isSweeping ? 0.25 : 1.0
      const speedFactor = 1 - Math.min(speed / MAX_SPEED, 1)
      const perpX = -s.vy / speed
      const perpY = s.vx / speed
      const curlForce = s.curl * speedFactor * curlMult
      s.vx += perpX * curlForce
      s.vy += perpY * curlForce
    }

    s.x += s.vx
    s.y += s.vy
  }

  for (let i = 0; i < updated.length; i++) {
    for (let j = i + 1; j < updated.length; j++) {
      const a = updated[i]
      const b = updated[j]
      const dx = b.x - a.x
      const dy = b.y - a.y
      const dist = Math.sqrt(dx * dx + dy * dy)
      const minDist = STONE_RADIUS * 2

      if (dist < minDist && dist > 0.01) {
        const nx = dx / dist
        const ny = dy / dist
        const dvx = a.vx - b.vx
        const dvy = a.vy - b.vy
        const dvn = dvx * nx + dvy * ny

        if (dvn > 0) {
          const impulse = dvn * COLLISION_BOUNCE
          a.vx -= impulse * nx
          a.vy -= impulse * ny
          b.vx += impulse * nx
          b.vy += impulse * ny
        }

        const overlap = minDist - dist
        if (overlap > 0) {
          a.x -= (overlap / 2) * nx
          a.y -= (overlap / 2) * ny
          b.x += (overlap / 2) * nx
          b.y += (overlap / 2) * ny
        }
      }
    }
  }

  for (const s of updated) {
    if (s.vx === 0 && s.vy === 0) continue
    const wasMoving = movingIds.has(s.id)
    const nowSpeed = Math.sqrt(s.vx * s.vx + s.vy * s.vy)
    if (wasMoving && nowSpeed < STOP_THRESHOLD) {
      s.vx = 0
      s.vy = 0
      const outOfBounds =
        s.y < BACK_LINE_Y ||
        s.y > DELIVERY_Y + 20 ||
        s.x < -STONE_RADIUS * 2 ||
        s.x > RINK_W + STONE_RADIUS * 2 ||
        s.y > HOG_LINE_Y
      onStoneStop(s.id, outOfBounds)
    }
  }

  return updated
}

export function isAnyStoneMoving(stones: Stone[]): boolean {
  return stones.some(
    (s) => Math.sqrt(s.vx * s.vx + s.vy * s.vy) > STOP_THRESHOLD
  )
}
