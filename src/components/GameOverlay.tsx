import { useGameStore } from '@/store/gameStore'
import { HOUSE_X } from '@/utils/physics'
import { calculateScores, StoneScoreDetail } from '@/utils/scoring'
import { useRef, useEffect, useState } from 'react'

export default function GameOverlay() {
  const { phase, tipText, redScore, yellowScore, finalStones, resetGame, setPhase } =
    useGameStore()
  const [details, setDetails] = useState<StoneScoreDetail[]>([])
  const miniCanvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (phase === 'gameover' && finalStones.length > 0) {
      const { details: d } = calculateScores(finalStones)
      setDetails(d.filter((s) => s.score > 0))
    }
  }, [phase, finalStones])

  useEffect(() => {
    if (phase !== 'gameover' || !miniCanvasRef.current || finalStones.length === 0) return
    const canvas = miniCanvasRef.current
    const size = 160
    canvas.width = size * 2
    canvas.height = size * 2
    const ctx = canvas.getContext('2d')!
    const dpr = 2
    ctx.scale(dpr, dpr)

    ctx.fillStyle = '#0F2540'
    ctx.fillRect(0, 0, size, size)

    const rinkScale = size / 200
    const ox = (size - 160 * rinkScale) / 2
    const oy = (size - 160 * rinkScale) / 2 + 10

    ctx.strokeStyle = 'rgba(255,255,255,0.3)'
    ctx.lineWidth = 1
    ctx.strokeRect(ox, oy, 160 * rinkScale, 160 * rinkScale)

    const cx = HOUSE_X * rinkScale + ox
    const cy = 80 * rinkScale + oy
    ;[56, 42, 28, 14].forEach((r, i) => {
      ctx.beginPath()
      ctx.arc(cx, cy, r * rinkScale, 0, Math.PI * 2)
      ctx.fillStyle = ['#3B82F6', '#F8FAFC', '#EF4444', '#F8FAFC'][i]
      ctx.globalAlpha = 0.5
      ctx.fill()
    })
    ctx.globalAlpha = 1

    for (const s of finalStones) {
      const sx = s.x * rinkScale + ox
      const sy = s.y * rinkScale + oy
      ctx.beginPath()
      ctx.arc(sx, sy, 6 * rinkScale, 0, Math.PI * 2)
      ctx.fillStyle = s.team === 'red' ? '#DC2626' : '#F59E0B'
      ctx.fill()
      ctx.strokeStyle = 'rgba(255,255,255,0.5)'
      ctx.lineWidth = 0.5
      ctx.stroke()
    }
  }, [phase, finalStones])

  if (phase === 'welcome') {
    return (
      <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#0B1929]/95">
        <div className="flex flex-col items-center gap-6 px-8 max-w-sm w-full">
          <div className="flex flex-col items-center gap-2">
            <div className="text-5xl mb-2">🥌</div>
            <h1 className="text-4xl font-bold text-white tracking-tight">
              冰壶石
            </h1>
            <p className="text-cyan-300/70 text-sm tracking-widest uppercase">
              Curling Game
            </p>
          </div>

          <div className="w-full flex flex-col gap-3 bg-white/5 rounded-xl p-4">
            <div className="flex items-start gap-3">
              <div className="w-7 h-7 rounded-full bg-cyan-500/20 flex items-center justify-center shrink-0 mt-0.5">
                <span className="text-cyan-400 text-sm">1</span>
              </div>
              <p className="text-white/70 text-sm leading-relaxed">
                <span className="text-white font-medium">拖拽发射</span> — 按住冰壶向后拖拽，调整方向和力度
              </p>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-7 h-7 rounded-full bg-cyan-500/20 flex items-center justify-center shrink-0 mt-0.5">
                <span className="text-cyan-400 text-sm">2</span>
              </div>
              <p className="text-white/70 text-sm leading-relaxed">
                <span className="text-white font-medium">擦冰微调</span> — 冰壶滑行时快速摩擦屏幕，延长滑行并减弱弧线
              </p>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-7 h-7 rounded-full bg-cyan-500/20 flex items-center justify-center shrink-0 mt-0.5">
                <span className="text-cyan-400 text-sm">3</span>
              </div>
              <p className="text-white/70 text-sm leading-relaxed">
                <span className="text-white font-medium">瞄准圆心</span> — 冰壶越靠近圆心得分越高，双方各8颗轮流发射
              </p>
            </div>
          </div>

          <div className="flex gap-4 items-center">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded-full bg-red-600" />
              <span className="text-white/50 text-xs">红队</span>
            </div>
            <span className="text-white/20 text-xs">VS</span>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded-full bg-amber-500" />
              <span className="text-white/50 text-xs">黄队</span>
            </div>
          </div>

          <button
            onClick={() => setPhase('aiming')}
            className="pointer-events-auto px-10 py-3.5 rounded-full bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-bold text-lg shadow-lg shadow-cyan-500/30 active:scale-95 transition-transform"
          >
            开始游戏
          </button>
        </div>
      </div>
    )
  }

  if (phase === 'aiming' || phase === 'sliding') {
    return (
      <div className="absolute bottom-0 left-0 right-0 z-10 pointer-events-none">
        <div className="flex flex-col items-center pb-6">
          {phase === 'sliding' && (
            <div className="mb-2 px-4 py-1.5 rounded-full bg-white/10 backdrop-blur-sm">
              <span className="text-cyan-300 text-sm font-bold animate-pulse">
                🧹 擦冰中
              </span>
            </div>
          )}
          <div className="px-5 py-2 rounded-full bg-black/40 backdrop-blur-sm">
            <span className="text-white/80 text-sm font-medium">{tipText}</span>
          </div>
        </div>
      </div>
    )
  }

  if (phase === 'gameover') {
    const winner =
      redScore > yellowScore
        ? 'red'
        : yellowScore > redScore
          ? 'yellow'
          : 'tie'
    const winText =
      winner === 'red'
        ? '红队获胜！'
        : winner === 'yellow'
          ? '黄队获胜！'
          : '平局！'
    const winColor =
      winner === 'red'
        ? 'text-red-400'
        : winner === 'yellow'
          ? 'text-amber-400'
          : 'text-white'

    return (
      <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/70 backdrop-blur-sm">
        <div className="flex flex-col items-center gap-4 px-6 py-8 max-w-sm w-full mx-4">
          <h2 className={`text-3xl font-bold ${winColor}`}>{winText}</h2>

          {finalStones.length > 0 && (
            <canvas
              ref={miniCanvasRef}
              className="rounded-lg border border-white/10"
              style={{ width: 160, height: 160 }}
            />
          )}

          <div className="flex gap-6 w-full justify-center">
            <div className="flex flex-col items-center gap-1">
              <div className="w-10 h-10 rounded-full bg-red-600 border-2 border-red-400 flex items-center justify-center">
                <span className="text-white text-sm font-bold">红</span>
              </div>
              <span className="text-red-300 text-2xl font-bold tabular-nums">
                {redScore}
              </span>
            </div>
            <div className="flex flex-col items-center justify-center">
              <span className="text-white/30 text-2xl font-light">vs</span>
            </div>
            <div className="flex flex-col items-center gap-1">
              <div className="w-10 h-10 rounded-full bg-amber-500 border-2 border-amber-300 flex items-center justify-center">
                <span className="text-white text-sm font-bold">黄</span>
              </div>
              <span className="text-amber-300 text-2xl font-bold tabular-nums">
                {yellowScore}
              </span>
            </div>
          </div>

          {details.length > 0 && (
            <div className="w-full max-h-32 overflow-y-auto rounded-lg bg-white/5 p-2">
              {details
                .sort((a, b) => b.score - a.score)
                .map((d) => (
                  <div
                    key={d.id}
                    className="flex justify-between items-center px-2 py-0.5 text-xs"
                  >
                    <span
                      className={
                        d.team === 'red' ? 'text-red-400' : 'text-amber-400'
                      }
                    >
                      {d.team === 'red' ? '红' : '黄'} · 距圆心{' '}
                      {d.distance.toFixed(1)}
                    </span>
                    <span className="text-white/70 font-mono">+{d.score}</span>
                  </div>
                ))}
            </div>
          )}

          <button
            onClick={resetGame}
            className="pointer-events-auto mt-2 px-8 py-3 rounded-full bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-bold text-lg shadow-lg shadow-cyan-500/25 active:scale-95 transition-transform"
          >
            再来一局
          </button>
        </div>
      </div>
    )
  }

  return null
}
