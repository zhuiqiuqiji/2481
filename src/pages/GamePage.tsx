import GameCanvas from '@/components/GameCanvas'
import ScoreBoard from '@/components/ScoreBoard'
import GameOverlay from '@/components/GameOverlay'

export default function GamePage() {
  return (
    <div className="relative w-full h-screen overflow-hidden bg-[#0B1929]">
      <GameCanvas />
      <ScoreBoard />
      <GameOverlay />
    </div>
  )
}
