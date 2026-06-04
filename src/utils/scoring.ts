import { Stone, HOUSE_X, HOUSE_Y, HOUSE_RADII, Team } from './physics'

export function getStoneScore(stone: Stone): number {
  const dx = stone.x - HOUSE_X
  const dy = stone.y - HOUSE_Y
  const dist = Math.sqrt(dx * dx + dy * dy)

  if (dist <= HOUSE_RADII[0]) return 10
  if (dist <= HOUSE_RADII[1]) return 8
  if (dist <= HOUSE_RADII[2]) return 6
  if (dist <= HOUSE_RADII[3]) return 4
  if (dist <= HOUSE_RADII[3] + 12) return 2
  return 0
}

export function calculateScores(
  stones: Stone[]
): { red: number; yellow: number; details: StoneScoreDetail[] } {
  const details: StoneScoreDetail[] = []
  let red = 0
  let yellow = 0

  for (const s of stones) {
    const score = getStoneScore(s)
    const detail: StoneScoreDetail = {
      id: s.id,
      team: s.team,
      x: s.x,
      y: s.y,
      distance: Math.sqrt((s.x - HOUSE_X) ** 2 + (s.y - HOUSE_Y) ** 2),
      score,
    }
    details.push(detail)
    if (s.team === 'red') red += score
    else yellow += score
  }

  return { red, yellow, details }
}

export interface StoneScoreDetail {
  id: string
  team: Team
  x: number
  y: number
  distance: number
  score: number
}
