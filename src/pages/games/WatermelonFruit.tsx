import { useEffect, useRef, useState } from 'react'
import confetti from 'canvas-confetti'
import { GameLayout } from '../../components/GameLayout'
import { GameResult } from '../../components/GameResult'
import { GAMES } from '../../data/games'
import { getStats, saveScore } from '../../utils/storage'
import { gameNow, gameRaf, cancelGameRaf, isGamePaused } from '../../utils/gameClock'
import { klaySound } from '../../utils/sound'

const gameMeta = GAMES.find(g => g.id === 'watermelon-fruit')!

const W = 310
const H = 390
const DANGER_Y = 74

const TIERS = [
  { name: 'Blueberry', r: 12, color: '#3b82f6', pts: 2 },
  { name: 'Cherry', r: 16, color: '#ef4444', pts: 4 },
  { name: 'Plum', r: 20, color: '#9333ea', pts: 8 },
  { name: 'Orange', r: 24, color: '#f97316', pts: 12 },
  { name: 'Apple', r: 29, color: '#dc2626', pts: 18 },
  { name: 'Pear', r: 34, color: '#a3e635', pts: 26 },
  { name: 'Peach', r: 40, color: '#fb7185', pts: 36 },
  { name: 'Pineapple', r: 46, color: '#facc15', pts: 48 },
  { name: 'Melon', r: 53, color: '#4ade80', pts: 64 },
  { name: 'Coconut', r: 60, color: '#78350f', pts: 84 },
  { name: 'Watermelon', r: 68, color: '#15803d', pts: 120 },
]

interface FruitBody {
  id: number
  tier: number
  x: number
  y: number
  vx: number
  vy: number
  bornAt: number
}

export default function WatermelonFruit() {
  const [score, setScore] = useState(0)
  const [nextTier, setNextTier] = useState(() => Math.floor(Math.random() * 5))
  const [curTier, setCurTier] = useState(() => Math.floor(Math.random() * 5))
  const [gameOver, setGameOver] = useState(false)
  const [bestScore, setBestScore] = useState<number | undefined>(() => getStats().bests[gameMeta.id])
  const [isNewBest, setIsNewBest] = useState(false)

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const bodiesRef = useRef<FruitBody[]>([])
  const dropXRef = useRef(W / 2)
  const curTierRef = useRef(curTier)
  const nextTierRef = useRef(nextTier)
  const draggingRef = useRef(false)
  const lastDropRef = useRef(0)
  const nextIdRef = useRef(1)
  const scoreRef = useRef(0)
  const overTimeRef = useRef(0)
  const overRef = useRef(false)
  const rafRef = useRef<number | null>(null)
  const lastFrameRef = useRef<number | null>(null)

  const finishGame = () => {
    if (overRef.current) return
    overRef.current = true
    setGameOver(true)
    klaySound.playBoom()
    const res = saveScore(gameMeta, scoreRef.current)
    setBestScore(res.bestScore)
    setIsNewBest(res.isNewBest)
  }

  const dropFruit = (xVal = dropXRef.current) => {
    const now = gameNow()
    if (overRef.current || isGamePaused() || now - lastDropRef.current < 340) return
    lastDropRef.current = now
    const t = curTierRef.current
    const r = TIERS[t].r
    const clampedX = Math.max(r + 6, Math.min(W - r - 6, xVal))
    bodiesRef.current.push({
      id: nextIdRef.current++,
      tier: t,
      x: clampedX,
      y: 44,
      vx: 0,
      vy: 30,
      bornAt: now,
    })
    klaySound.playTick(480 - t * 25, 0.04, 0.06)

    const upcoming = nextTierRef.current
    const freshNext = Math.floor(Math.random() * 5)
    curTierRef.current = upcoming
    nextTierRef.current = freshNext
    setCurTier(upcoming)
    setNextTier(freshNext)
  }

  useEffect(() => {
    lastFrameRef.current = gameNow()
    const step = (now: number) => {
      if (isGamePaused()) {
        lastFrameRef.current = now
        rafRef.current = gameRaf(step)
        return
      }
      const dt = Math.min((now - (lastFrameRef.current ?? now)) / 1000, 0.032)
      lastFrameRef.current = now
      const sub = 4
      const sdt = dt / sub
      if (!overRef.current) {
        for (let s = 0; s < sub; s++) {
          const bodies = bodiesRef.current
          for (const b of bodies) {
            b.vy += 680 * sdt
            b.x += b.vx * sdt
            b.y += b.vy * sdt

            const r = TIERS[b.tier].r
            if (b.x - r < 6) {
              b.x = 6 + r
              b.vx = Math.abs(b.vx) * 0.25
            } else if (b.x + r > W - 6) {
              b.x = W - 6 - r
              b.vx = -Math.abs(b.vx) * 0.25
            }
            if (b.y + r > H - 6) {
              b.y = H - 6 - r
              b.vy = -Math.abs(b.vy) * 0.18
              b.vx *= 0.88
            }
          }

          // Merge pass + circle collision resolution
          const mergedIds = new Set<number>()
          const newSpawns: FruitBody[] = []

          for (let i = 0; i < bodies.length; i++) {
            const a = bodies[i]
            if (mergedIds.has(a.id)) continue
            for (let j = i + 1; j < bodies.length; j++) {
              const b = bodies[j]
              if (mergedIds.has(b.id)) continue
              const dx = b.x - a.x
              const dy = b.y - a.y
              const rawDist = Math.hypot(dx, dy)
              const minD = TIERS[a.tier].r + TIERS[b.tier].r
              if (rawDist < minD) {
                if (a.tier === b.tier && a.tier < TIERS.length - 1) {
                  mergedIds.add(a.id)
                  mergedIds.add(b.id)
                  const nextT = a.tier + 1
                  newSpawns.push({
                    id: nextIdRef.current++,
                    tier: nextT,
                    x: (a.x + b.x) / 2,
                    y: (a.y + b.y) / 2,
                    vx: (a.vx + b.vx) * 0.3,
                    vy: -60,
                    bornAt: now,
                  })
                  scoreRef.current += TIERS[nextT].pts
                  setScore(scoreRef.current)
                  klaySound.playChime(320 + nextT * 45)
                  if (nextT === TIERS.length - 1) confetti({ particleCount: 90, spread: 70 })
                  break
                } else {
                  const nx = rawDist > 0.001 ? dx / rawDist : 1
                  const ny = rawDist > 0.001 ? dy / rawDist : 0
                  const ov = (minD - rawDist) * 0.5
                  a.x -= nx * ov
                  a.y -= ny * ov
                  b.x += nx * ov
                  b.y += ny * ov

                  const rvx = a.vx - b.vx
                  const rvy = a.vy - b.vy
                  const sep = rvx * nx + rvy * ny
                  if (sep > 0) {
                    const imp = sep * 0.62
                    a.vx -= imp * nx
                    a.vy -= imp * ny
                    b.vx += imp * nx
                    b.vy += imp * ny
                  }
                }
              }
            }
          }

          if (mergedIds.size > 0) {
            bodiesRef.current = bodies.filter(b => !mergedIds.has(b.id))
            bodiesRef.current.push(...newSpawns)
          }
        }

        // Danger line overflow timer (> 2s above red line after landing)
        const above = bodiesRef.current.some(b => now - b.bornAt > 1200 && b.y - TIERS[b.tier].r < DANGER_Y)
        if (above) {
          overTimeRef.current += dt
          if (overTimeRef.current > 2.0) finishGame()
        } else {
          overTimeRef.current = 0
        }
      }

      // Draw Container
      const c = canvasRef.current
      const ctx = c?.getContext('2d')
      if (c && ctx) {
        ctx.clearRect(0, 0, W, H)
        ctx.fillStyle = '#fef3c7'
        ctx.fillRect(0, 0, W, H)

        // Glass jar wall
        ctx.strokeStyle = '#d97706'
        ctx.lineWidth = 6
        ctx.strokeRect(3, 3, W - 6, H - 6)

        // Danger Line
        ctx.save()
        ctx.setLineDash([6, 6])
        ctx.strokeStyle = overTimeRef.current > 0 ? '#dc2626' : 'rgba(220,38,38,0.45)'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.moveTo(6, DANGER_Y)
        ctx.lineTo(W - 6, DANGER_Y)
        ctx.stroke()
        ctx.restore()

        // Ghost Dropper Guide
        if (!overRef.current) {
          const t = curTierRef.current
          const r = TIERS[t].r
          const gx = Math.max(r + 6, Math.min(W - r - 6, dropXRef.current))
          ctx.strokeStyle = 'rgba(0,0,0,0.12)'
          ctx.lineWidth = 1.5
          ctx.beginPath()
          ctx.moveTo(gx, 44)
          ctx.lineTo(gx, H - 6)
          ctx.stroke()
          ctx.fillStyle = TIERS[t].color
          ctx.beginPath()
          ctx.arc(gx, 44, r, 0, Math.PI * 2)
          ctx.fill()
        }

        // Settled & falling fruits
        for (const b of bodiesRef.current) {
          const spec = TIERS[b.tier]
          ctx.save()
          ctx.beginPath()
          ctx.arc(b.x, b.y, spec.r, 0, Math.PI * 2)
          ctx.fillStyle = spec.color
          ctx.fill()
          ctx.strokeStyle = 'rgba(0,0,0,0.22)'
          ctx.lineWidth = 1.5
          ctx.stroke()
          // Highlight
          ctx.fillStyle = 'rgba(255,255,255,0.28)'
          ctx.beginPath()
          ctx.arc(b.x - spec.r * 0.3, b.y - spec.r * 0.3, spec.r * 0.25, 0, Math.PI * 2)
          ctx.fill()
          ctx.restore()
        }
      }

      rafRef.current = gameRaf(step)
    }

    rafRef.current = gameRaf(step)
    return () => {
      if (rafRef.current) cancelGameRaf(rafRef.current)
    }
  }, [])

  const canvasX = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    return ((e.clientX - r.left) * W) / r.width
  }

  const restart = () => {
    bodiesRef.current = []
    scoreRef.current = 0
    overTimeRef.current = 0
    overRef.current = false
    lastDropRef.current = 0
    draggingRef.current = false
    const t0 = Math.floor(Math.random() * 5)
    const t1 = Math.floor(Math.random() * 5)
    curTierRef.current = t0
    nextTierRef.current = t1
    setCurTier(t0)
    setNextTier(t1)
    setScore(0)
    setGameOver(false)
    setIsNewBest(false)
  }

  return (
    <GameLayout title={gameMeta.name} description={gameMeta.description} rules={gameMeta.rules}>
      <div className="max-w-sm mx-auto flex flex-col items-center gap-2.5 select-none">
        <div className="w-full flex items-center justify-between text-xs font-black px-2">
          <span className="text-amber-300 text-sm">Score: {score}</span>
          <span className="flex items-center gap-1.5 text-slate-200">
            Next:
            <span
              className="inline-block w-4 h-4 rounded-full border border-white/50"
              style={{ backgroundColor: TIERS[nextTier].color }}
              title={TIERS[nextTier].name}
            />
            {TIERS[nextTier].name}
          </span>
        </div>

        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          aria-label="Watermelon Merge jar"
          className="w-full max-w-[310px] aspect-[310/390] rounded-2xl shadow-2xl touch-none cursor-pointer"
          onPointerMove={e => {
            dropXRef.current = canvasX(e)
          }}
          onPointerDown={e => {
            e.currentTarget.setPointerCapture(e.pointerId)
            draggingRef.current = true
            dropXRef.current = canvasX(e)
          }}
          onPointerUp={e => {
            if (!draggingRef.current) return
            draggingRef.current = false
            dropXRef.current = canvasX(e)
            dropFruit(dropXRef.current)
          }}
          onPointerCancel={() => {
            draggingRef.current = false
          }}
        />
        <p className="text-xs text-slate-400 font-bold">Tap or slide to drop &amp; merge matching fruits!</p>

        {gameOver && (
          <GameResult
            game={gameMeta}
            score={score}
            isWin={false}
            isNewBest={isNewBest}
            bestScore={bestScore}
            message="Jar overflowed!"
            onRestart={restart}
          />
        )}
      </div>
    </GameLayout>
  )
}
