import { useEffect, useRef, useState } from 'react'
import confetti from 'canvas-confetti'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, RotateCcw } from 'lucide-react'
import { GameLayout } from '../../components/GameLayout'
import { GAMES } from '../../data/games'
import { GLAZE_LEVELS, glideBead, type GlideDir } from '../../games/pokkyPuzzleLogic'
import { getStats, saveScore } from '../../utils/storage'
import { isGamePaused } from '../../utils/gameClock'
import { klaySound } from '../../utils/sound'

const gameMeta = GAMES.find(g => g.id === 'glaze-glide')!

export default function GlazeGlide() {
  const [levelIdx, setLevelIdx] = useState(0)
  const level = GLAZE_LEVELS[levelIdx]
  const totalOpen = level.rows * level.cols - level.walls.length

  const [pos, setPos] = useState<[number, number]>(level.start)
  const [glazed, setGlazed] = useState<Set<string>>(() => new Set([`${level.start[0]},${level.start[1]}`]))
  const [solved, setSolved] = useState(false)
  const [bestLevel, setBestLevel] = useState<number | undefined>(() => getStats().bests[gameMeta.id])
  const swipeRef = useRef<{ x: number; y: number } | null>(null)

  const selectLevel = (idx: number) => {
    const next = GLAZE_LEVELS[idx % GLAZE_LEVELS.length]
    setLevelIdx(idx % GLAZE_LEVELS.length)
    setPos(next.start)
    setGlazed(new Set([`${next.start[0]},${next.start[1]}`]))
    setSolved(false)
  }

  const move = (dir: GlideDir) => {
    if (solved || isGamePaused()) return
    const res = glideBead(level, glazed, pos, dir)
    if (!res.moved) return
    klaySound.playTick(560, 0.035, 0.05)
    setPos(res.nextPos)
    setGlazed(res.nextGlazed)

    if (res.nextGlazed.size >= totalOpen) {
      setSolved(true)
      klaySound.playChime(659)
      confetti({ particleCount: 75, spread: 60 })
      const saved = saveScore(gameMeta, levelIdx + 1)
      setBestLevel(saved.bestScore)
    }
  }

  const moveRef = useRef(move)
  useEffect(() => {
    moveRef.current = move
  })

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isGamePaused() || document.querySelector('dialog[open]')) return
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault()
        moveRef.current('up')
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault()
        moveRef.current('down')
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault()
        moveRef.current('left')
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault()
        moveRef.current('right')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const wallSet = new Set(level.walls)
  const pct = Math.round((glazed.size / Math.max(1, totalOpen)) * 100)

  return (
    <GameLayout title={gameMeta.name} description={gameMeta.description} rules={gameMeta.rules}>
      <div className="max-w-sm mx-auto flex flex-col items-center gap-3 select-none">
        <div className="w-full flex items-center justify-between text-xs font-black px-2">
          <span className="text-sky-300">
            Level {levelIdx + 1}: {level.name}
          </span>
          <span className="text-amber-300">
            {pct}% Glazed{bestLevel !== undefined ? ` · Best ${bestLevel}` : ''}
          </span>
        </div>

        <div
          className="grid gap-1 p-2 rounded-2xl bg-[#191d36] border-2 border-white/15 w-full max-w-[300px] aspect-square touch-none shadow-2xl"
          style={{ gridTemplateColumns: `repeat(${level.cols}, minmax(0, 1fr))` }}
          aria-label="Glaze Glide board"
          onPointerDown={e => {
            e.currentTarget.setPointerCapture(e.pointerId)
            swipeRef.current = { x: e.clientX, y: e.clientY }
          }}
          onPointerUp={e => {
            if (!swipeRef.current) return
            const dx = e.clientX - swipeRef.current.x
            const dy = e.clientY - swipeRef.current.y
            swipeRef.current = null
            if (Math.hypot(dx, dy) < 18) return
            if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 'right' : 'left')
            else move(dy > 0 ? 'down' : 'up')
          }}
          onPointerCancel={() => {
            swipeRef.current = null
          }}
        >
          {Array.from({ length: level.rows * level.cols }, (_, idx) => {
            const r = Math.floor(idx / level.cols)
            const c = idx % level.cols
            const key = `${r},${c}`
            const isWall = wallSet.has(key)
            const isGlazed = glazed.has(key)
            const isBead = pos[0] === r && pos[1] === c

            return (
              <div
                key={key}
                style={{ backgroundColor: isGlazed && !isWall ? level.accent : undefined }}
                className={`rounded-md flex items-center justify-center transition-colors ${
                  isWall
                    ? 'bg-slate-950 border border-white/25 shadow-inner'
                    : isGlazed
                    ? 'border border-white/30'
                    : 'bg-white/10 border border-white/5'
                }`}
              >
                {isBead && (
                  <span className="w-3/5 h-3/5 rounded-full bg-white border-2 border-slate-900 shadow-lg" />
                )}
              </div>
            )
          })}
        </div>

        {solved ? (
          <button
            type="button"
            onClick={() => selectLevel(levelIdx + 1)}
            className="w-full max-w-[300px] py-3 rounded-xl bg-gradient-to-r from-amber-300 to-cyan-300 text-slate-950 font-black"
          >
            Glaze Next Panel ({((levelIdx + 1) % GLAZE_LEVELS.length) + 1}) →
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button type="button" aria-label="Slide left" onClick={() => move('left')} className="p-3 rounded-xl bg-white/10 border border-white/15">
              <ArrowLeft size={16} />
            </button>
            <button type="button" aria-label="Slide up" onClick={() => move('up')} className="p-3 rounded-xl bg-white/10 border border-white/15">
              <ArrowUp size={16} />
            </button>
            <button type="button" aria-label="Slide down" onClick={() => move('down')} className="p-3 rounded-xl bg-white/10 border border-white/15">
              <ArrowDown size={16} />
            </button>
            <button type="button" aria-label="Slide right" onClick={() => move('right')} className="p-3 rounded-xl bg-white/10 border border-white/15">
              <ArrowRight size={16} />
            </button>
            <button type="button" aria-label="Reset panel" onClick={() => selectLevel(levelIdx)} className="p-3 rounded-xl bg-white/5 border border-white/15">
              <RotateCcw size={16} />
            </button>
          </div>
        )}
      </div>
    </GameLayout>
  )
}
