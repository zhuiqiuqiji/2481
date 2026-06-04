import { useGameStore } from '@/store/gameStore'
import { STONES_PER_TEAM } from '@/utils/physics'

export default function ScoreBoard() {
  const { currentTeam, redRemaining, yellowRemaining, redScore, yellowScore, phase } =
    useGameStore()

  return (
    <div className="absolute top-0 left-0 right-0 z-10 pointer-events-none">
      <div className="flex items-center justify-between px-3 py-2 bg-gradient-to-b from-black/60 to-transparent">
        <div className={`flex items-center gap-2 ${currentTeam === 'red' && phase !== 'gameover' ? 'opacity-100' : 'opacity-60'}`}>
          <div className="relative">
            <div className="w-8 h-8 rounded-full bg-red-600 border-2 border-red-400 flex items-center justify-center shadow-lg">
              <span className="text-white text-xs font-bold">红</span>
            </div>
            {currentTeam === 'red' && phase !== 'gameover' && (
              <div className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-white rounded-full animate-pulse" />
            )}
          </div>
          <div className="flex flex-col">
            <span className="text-white text-lg font-bold leading-none tabular-nums">
              {redScore}
            </span>
            <div className="flex gap-0.5 mt-0.5">
              {Array.from({ length: STONES_PER_TEAM }).map((_, i) => (
                <div
                  key={i}
                  className={`w-1.5 h-1.5 rounded-full ${
                    i < redRemaining ? 'bg-red-400' : 'bg-red-900/50'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-col items-center">
          <span className="text-white/50 text-[10px] uppercase tracking-widest">Curling</span>
          <span className="text-white/80 text-xs font-semibold">冰壶石</span>
        </div>

        <div className={`flex items-center gap-2 ${currentTeam === 'yellow' && phase !== 'gameover' ? 'opacity-100' : 'opacity-60'}`}>
          <div className="flex flex-col items-end">
            <span className="text-white text-lg font-bold leading-none tabular-nums">
              {yellowScore}
            </span>
            <div className="flex gap-0.5 mt-0.5">
              {Array.from({ length: STONES_PER_TEAM }).map((_, i) => (
                <div
                  key={i}
                  className={`w-1.5 h-1.5 rounded-full ${
                    i < yellowRemaining ? 'bg-amber-400' : 'bg-amber-900/50'
                  }`}
                />
              ))}
            </div>
          </div>
          <div className="relative">
            <div className="w-8 h-8 rounded-full bg-amber-500 border-2 border-amber-300 flex items-center justify-center shadow-lg">
              <span className="text-white text-xs font-bold">黄</span>
            </div>
            {currentTeam === 'yellow' && phase !== 'gameover' && (
              <div className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-white rounded-full animate-pulse" />
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
