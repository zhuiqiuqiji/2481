import { create } from 'zustand'
import { Team, Stone } from '@/utils/physics'

export type Phase = 'welcome' | 'aiming' | 'sliding' | 'gameover'

interface GameState {
  phase: Phase
  currentTeam: Team
  turnNumber: number
  redRemaining: number
  yellowRemaining: number
  redScore: number
  yellowScore: number
  tipText: string
  finalStones: Stone[]
  resetKey: number

  setPhase: (phase: Phase) => void
  setTeam: (team: Team) => void
  nextTurn: () => void
  useStone: () => void
  setScores: (red: number, yellow: number) => void
  setTip: (text: string) => void
  setFinalStones: (stones: Stone[]) => void
  resetGame: () => void
}

export const useGameStore = create<GameState>((set, get) => ({
  phase: 'welcome' as Phase,
  currentTeam: 'red',
  turnNumber: 0,
  redRemaining: 8,
  yellowRemaining: 8,
  redScore: 0,
  yellowScore: 0,
  tipText: '',
  finalStones: [],
  resetKey: 0,

  setPhase: (phase) => {
    const tips: Record<Phase, string> = {
      welcome: '',
      aiming: '向后拖拽冰壶发射',
      sliding: '快速摩擦屏幕擦冰！',
      gameover: '',
    }
    set({ phase, tipText: tips[phase] })
  },

  setTeam: (team) => set({ currentTeam: team }),

  nextTurn: () => {
    const { currentTeam, turnNumber } = get()
    const nextTeam: Team = currentTeam === 'red' ? 'yellow' : 'red'
    set({ currentTeam: nextTeam, turnNumber: turnNumber + 1 })
  },

  useStone: () => {
    const { currentTeam, redRemaining, yellowRemaining } = get()
    if (currentTeam === 'red') {
      set({ redRemaining: Math.max(0, redRemaining - 1) })
    } else {
      set({ yellowRemaining: Math.max(0, yellowRemaining - 1) })
    }
  },

  setScores: (red, yellow) => set({ redScore: red, yellowScore: yellow }),

  setTip: (text) => set({ tipText: text }),

  setFinalStones: (stones) => set({ finalStones: stones }),

  resetGame: () => {
    const { resetKey } = get()
    set({
      phase: 'aiming',
      currentTeam: 'red',
      turnNumber: 0,
      redRemaining: 8,
      yellowRemaining: 8,
      redScore: 0,
      yellowScore: 0,
      tipText: '向后拖拽冰壶发射',
      finalStones: [],
      resetKey: resetKey + 1,
    })
  },
}))
