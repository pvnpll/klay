import { useState } from 'react'
import { GameLayout } from '../../components/GameLayout'
import { GameResult } from '../../components/GameResult'
import { GAMES } from '../../data/games'
import {
  BLOCK_SHAPES,
  canPlaceBlockShape,
  createEmptyBlockBoard,
  hasAnyValidBlockMove,
  placeBlockShape,
  type PolyominoShape,
} from '../../games/pokkyPuzzleLogic'
import { getStats, saveScore } from '../../utils/storage'
import { klaySound } from '../../utils/sound'

const gameMeta = GAMES.find(g => g.id === 'block-snap')!

function randomTray(): PolyominoShape[] {
  return Array.from({ length: 3 }, () => BLOCK_SHAPES[Math.floor(Math.random() * BLOCK_SHAPES.length)])
}

export default function BlockSnap() {
  const [board, setBoard] = useState<(string | null)[][]>(createEmptyBlockBoard)
  const [tray, setTray] = useState<(PolyominoShape | null)[]>(randomTray)
  const [selectedIdx, setSelectedIdx] = useState<number | null>(0)
  const [hoverCell, setHoverCell] = useState<[number, number] | null>(null)
  const [score, setScore] = useState(0)
  const [comboMsg, setComboMsg] = useState('')
  const [gameOver, setGameOver] = useState(false)
  const [bestScore, setBestScore] = useState<number | undefined>(() => getStats().bests[gameMeta.id])
  const [isNewBest, setIsNewBest] = useState(false)

  const selectedShape = selectedIdx !== null ? tray[selectedIdx] : null

  const tryPlaceAt = (r: number, c: number) => {
    if (gameOver || selectedIdx === null || !selectedShape) return
    const result = placeBlockShape(board, selectedShape, r, c)
    if (!result) {
      klaySound.playTick(190, 0.04, 0.05)
      setHoverCell(null)
      return
    }

    const nextScore = score + result.points
    setBoard(result.nextBoard)
    setScore(nextScore)
    setHoverCell(null)

    if (result.clearedLines > 0) {
      klaySound.playChime(587)
      setComboMsg(result.clearedLines > 1 ? `✨ ${result.clearedLines}x Line Clear!` : 'Line cleared!')
    } else {
      klaySound.playTick(540, 0.04, 0.06)
      setComboMsg('')
    }

    let nextTray = tray.map((item, idx) => (idx === selectedIdx ? null : item))
    if (nextTray.every(item => item === null)) {
      nextTray = randomTray()
    }
    setTray(nextTray)

    const nextSel = nextTray.findIndex(item => item !== null)
    setSelectedIdx(nextSel >= 0 ? nextSel : null)

    if (!hasAnyValidBlockMove(result.nextBoard, nextTray)) {
      setGameOver(true)
      klaySound.playBoom()
      const saved = saveScore(gameMeta, nextScore)
      setBestScore(saved.bestScore)
      setIsNewBest(saved.isNewBest)
    }
  }

  const restart = () => {
    setBoard(createEmptyBlockBoard())
    const fresh = randomTray()
    setTray(fresh)
    setSelectedIdx(0)
    setHoverCell(null)
    setScore(0)
    setComboMsg('')
    setGameOver(false)
    setIsNewBest(false)
  }

  const previewSet = new Set<string>()
  const previewValid =
    hoverCell && selectedShape ? canPlaceBlockShape(board, selectedShape, hoverCell[0], hoverCell[1]) : false
  if (hoverCell && selectedShape && previewValid) {
    for (const [dr, dc] of selectedShape.cells) {
      previewSet.add(`${hoverCell[0] + dr},${hoverCell[1] + dc}`)
    }
  }

  return (
    <GameLayout title={gameMeta.name} description={gameMeta.description} rules={gameMeta.rules}>
      <div className="max-w-sm mx-auto flex flex-col items-center gap-3 select-none">
        <div className="w-full flex items-center justify-between text-xs font-black px-2">
          <span className="text-amber-300 text-sm tabular-nums">Score: {score}</span>
          <span className="text-emerald-300">{comboMsg}</span>
        </div>

        {/* 10x10 Board */}
        <div
          className="grid grid-cols-10 gap-1 p-2 rounded-2xl bg-slate-900/90 border-2 border-indigo-400/30 w-full max-w-[310px] aspect-square shadow-2xl"
          aria-label="Block Snap grid"
          onPointerLeave={() => setHoverCell(null)}
        >
          {board.map((row, r) =>
            row.map((cellColor, c) => {
              const isPrev = previewSet.has(`${r},${c}`)
              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  aria-label={`Cell ${r + 1},${c + 1}${cellColor ? ' filled' : ' empty'}`}
                  onPointerEnter={() => setHoverCell([r, c])}
                  onClick={() => tryPlaceAt(r, c)}
                  style={{
                    backgroundColor: cellColor || (isPrev && selectedShape ? `${selectedShape.color}70` : undefined),
                  }}
                  className={`rounded-sm border ${
                    cellColor
                      ? 'border-white/30 shadow-inner'
                      : isPrev
                      ? 'border-white/60'
                      : 'bg-white/5 border-white/10 hover:border-white/30'
                  }`}
                />
              )
            }),
          )}
        </div>

        {/* 3-Piece Tray */}
        <div className="grid grid-cols-3 gap-2 w-full max-w-[310px]" aria-label="Piece tray">
          {tray.map((shape, idx) => {
            if (!shape) {
              return <div key={idx} className="h-20 rounded-xl bg-white/[0.02] border border-white/5" />
            }
            const maxR = Math.max(...shape.cells.map(([r]) => r)) + 1
            const maxC = Math.max(...shape.cells.map(([, c]) => c)) + 1
            const isSel = selectedIdx === idx
            return (
              <button
                key={idx}
                type="button"
                aria-pressed={isSel}
                aria-label={`Select piece ${idx + 1} (${shape.id})`}
                onClick={() => {
                  klaySound.playTick(500)
                  setSelectedIdx(idx)
                }}
                className={`h-20 rounded-xl border-2 flex items-center justify-center p-2 transition-all ${
                  isSel
                    ? 'bg-white/15 border-amber-300 shadow-lg scale-105'
                    : 'bg-white/5 border-white/15 hover:bg-white/10'
                }`}
              >
                <div
                  className="grid gap-0.5"
                  style={{ gridTemplateColumns: `repeat(${maxC}, 12px)`, gridTemplateRows: `repeat(${maxR}, 12px)` }}
                >
                  {Array.from({ length: maxR * maxC }, (_, cellIdx) => {
                    const rr = Math.floor(cellIdx / maxC)
                    const cc = cellIdx % maxC
                    const filled = shape.cells.some(([dr, dc]) => dr === rr && dc === cc)
                    return (
                      <span
                        key={cellIdx}
                        style={{ backgroundColor: filled ? shape.color : 'transparent' }}
                        className="w-3 h-3 rounded-[2px]"
                      />
                    )
                  })}
                </div>
              </button>
            )
          })}
        </div>

        <p className="text-[11px] text-slate-400 font-bold">
          Pick a shape below, then tap where its top-left tile lands on the 10×10 grid.
        </p>

        {gameOver && (
          <GameResult
            game={gameMeta}
            score={score}
            isWin={false}
            isNewBest={isNewBest}
            bestScore={bestScore}
            message="No pieces left fit!"
            onRestart={restart}
          />
        )}
      </div>
    </GameLayout>
  )
}
