import { useState } from 'react'
import confetti from 'canvas-confetti'
import { RotateCcw, Undo2, Plus } from 'lucide-react'
import { GameLayout } from '../../components/GameLayout'
import { GAMES } from '../../data/games'
import {
  TUBE_CAP,
  applyTubePour,
  generateWaterSortLevel,
  isWaterSortComplete,
} from '../../games/pokkyPuzzleLogic'
import { getStats, saveScore } from '../../utils/storage'
import { klaySound } from '../../utils/sound'

const gameMeta = GAMES.find(g => g.id === 'color-sort')!

const LIQUID_COLORS: Record<string, string> = {
  rose: '#fb7185',
  sky: '#38bdf8',
  emerald: '#34d399',
  amber: '#fbbf24',
  violet: '#a78bfa',
  orange: '#fb923c',
  cyan: '#22d3ee',
}

export default function ColorSort() {
  const [level, setLevel] = useState(1)
  const [initialTubes, setInitialTubes] = useState<string[][]>(() => generateWaterSortLevel(1))
  const [tubes, setTubes] = useState<string[][]>(() => initialTubes.map(t => [...t]))
  const [history, setHistory] = useState<{ tubes: string[][]; usedExtraTube: boolean }[]>([])
  const [selected, setSelected] = useState<number | null>(null)
  const [usedExtraTube, setUsedExtraTube] = useState(false)
  const [solved, setSolved] = useState(false)
  const [bestLevel, setBestLevel] = useState<number | undefined>(() => getStats().bests[gameMeta.id])

  const loadLevel = (lvl: number) => {
    const generated = generateWaterSortLevel(lvl)
    setLevel(lvl)
    setInitialTubes(generated)
    setTubes(generated.map(t => [...t]))
    setHistory([])
    setSelected(null)
    setUsedExtraTube(false)
    setSolved(false)
  }

  const handleTubeTap = (idx: number) => {
    if (solved) return
    if (selected === null) {
      if (!tubes[idx].length) return
      klaySound.playTick(540)
      setSelected(idx)
      return
    }
    if (selected === idx) {
      setSelected(null)
      return
    }

    const poured = applyTubePour(tubes, selected, idx)
    if (!poured) {
      if (tubes[idx].length > 0) {
        klaySound.playTick(440)
        setSelected(idx)
      } else {
        klaySound.playTick(200)
        setSelected(null)
      }
      return
    }

    klaySound.playTick(680)
    setHistory(h => [...h.slice(-29), { tubes: tubes.map(t => [...t]), usedExtraTube }])
    setTubes(poured)
    setSelected(null)

    if (isWaterSortComplete(poured)) {
      setSolved(true)
      klaySound.playChime(587)
      confetti({ particleCount: 75, spread: 60 })
      const saved = saveScore(gameMeta, level)
      setBestLevel(saved.bestScore)
    }
  }

  return (
    <GameLayout title={gameMeta.name} description={gameMeta.description} rules={gameMeta.rules}>
      <div className="max-w-md mx-auto flex flex-col items-center gap-4 select-none">
        <div className="w-full flex items-center justify-between text-xs font-black px-2">
          <span className="text-sky-300 text-sm">Level {level}</span>
          {bestLevel !== undefined && <span className="text-amber-300">Best Level: {bestLevel}</span>}
        </div>

        {/* Glass Test Tubes */}
        <div className="flex flex-wrap justify-center gap-3 py-2" aria-label="Color sorting tubes">
          {tubes.map((tube, idx) => {
            const isSel = selected === idx
            const complete = tube.length === TUBE_CAP && tube.every(c => c === tube[0])
            return (
              <button
                key={idx}
                type="button"
                aria-pressed={isSel}
                aria-label={`Tube ${idx + 1}, ${tube.length} layers`}
                onClick={() => handleTubeTap(idx)}
                className={`relative w-12 h-36 rounded-b-2xl rounded-t-md border-2 p-1 flex flex-col-reverse gap-0.5 transition-all ${
                  isSel
                    ? '-translate-y-2 border-amber-300 bg-white/15 shadow-[0_0_20px_rgba(252,211,77,0.45)]'
                    : complete
                    ? 'border-emerald-400/70 bg-emerald-500/10'
                    : 'border-white/30 bg-white/5 hover:border-white/55'
                }`}
              >
                {tube.map((colorKey, layerIdx) => (
                  <span
                    key={layerIdx}
                    style={{ backgroundColor: LIQUID_COLORS[colorKey] || '#cbd5e1' }}
                    className="w-full h-7 rounded-sm border border-black/15"
                  />
                ))}
              </button>
            )
          })}
        </div>

        {solved ? (
          <div className="w-full rounded-2xl bg-emerald-500/15 border border-emerald-400/40 p-4 text-center space-y-3">
            <h2 className="text-xl font-black text-emerald-200">Level {level} Sorted! ✨</h2>
            <button
              type="button"
              onClick={() => loadLevel(level + 1)}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-300 to-cyan-300 text-slate-950 font-black"
            >
              Next Level ({level + 1}) →
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-center gap-2 text-xs font-bold">
            <button
              type="button"
              disabled={!history.length}
              onClick={() => {
                const prev = history[history.length - 1]
                if (!prev) return
                klaySound.playTick(420)
                setTubes(prev.tubes.map(t => [...t]))
                setUsedExtraTube(prev.usedExtraTube)
                setHistory(h => h.slice(0, -1))
                setSelected(null)
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 border border-white/15 disabled:opacity-35"
            >
              <Undo2 size={14} /> Undo
            </button>

            <button
              type="button"
              disabled={usedExtraTube}
              onClick={() => {
                if (usedExtraTube) return
                klaySound.playChime(660)
                setHistory(h => [...h.slice(-29), { tubes: tubes.map(t => [...t]), usedExtraTube }])
                setTubes(t => [...t, []])
                setUsedExtraTube(true)
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 border border-white/15 disabled:opacity-35"
            >
              <Plus size={14} /> Extra Tube
            </button>

            <button
              type="button"
              onClick={() => {
                setTubes(initialTubes.map(t => [...t]))
                setHistory([])
                setSelected(null)
                setUsedExtraTube(false)
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 border border-white/15"
            >
              <RotateCcw size={14} /> Reset
            </button>
          </div>
        )}
      </div>
    </GameLayout>
  )
}
