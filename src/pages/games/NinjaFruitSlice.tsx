import { useEffect, useRef, useState } from 'react'
import { GameLayout } from '../../components/GameLayout'
import { GameResult } from '../../components/GameResult'
import { GAMES } from '../../data/games'
import { getStats, saveScore } from '../../utils/storage'
import { gameNow, gameRaf, cancelGameRaf, isGamePaused } from '../../utils/gameClock'
import { klaySound } from '../../utils/sound'

const gameMeta = GAMES.find(g => g.id === 'ninja-fruit-slice')!

const W = 340
const H = 400

interface FruitType {
  name: string
  r: number
  fill: string
  inner: string
}

const FRUITS: FruitType[] = [
  { name: 'Watermelon', r: 28, fill: '#15803d', inner: '#f43f5e' },
  { name: 'Orange', r: 22, fill: '#ea580c', inner: '#fb923c' },
  { name: 'Apple', r: 21, fill: '#dc2626', inner: '#fef3c7' },
  { name: 'Kiwi', r: 19, fill: '#78350f', inner: '#84cc16' },
  { name: 'Lemon', r: 20, fill: '#eab308', inner: '#fef08a' },
]

interface FlyingObj {
  id: number
  isBomb: boolean
  fruit: FruitType
  x: number
  y: number
  vx: number
  vy: number
  rot: number
  vr: number
  sliced: boolean
}

interface Half {
  x: number
  y: number
  vx: number
  vy: number
  rot: number
  vr: number
  color: string
  inner: string
  r: number
  side: -1 | 1
}

interface Drop {
  x: number
  y: number
  vx: number
  vy: number
  color: string
  life: number
}

const distPointToSegment = (
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
) => {
  const vx = x2 - x1
  const vy = y2 - y1
  const lenSq = vx * vx + vy * vy
  if (lenSq <= 0.0001) return Math.hypot(px - x1, py - y1)
  const t = Math.max(0, Math.min(1, ((px - x1) * vx + (py - y1) * vy) / lenSq))
  return Math.hypot(px - (x1 + t * vx), py - (y1 + t * vy))
}

export default function NinjaFruitSlice() {
  const [score, setScore] = useState(0)
  const [misses, setMisses] = useState(0)
  const [comboText, setComboText] = useState('')
  const [gameOver, setGameOver] = useState(false)
  const [bestScore, setBestScore] = useState<number | undefined>(() => getStats().bests[gameMeta.id])
  const [isNewBest, setIsNewBest] = useState(false)

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const objectsRef = useRef<FlyingObj[]>([])
  const halvesRef = useRef<Half[]>([])
  const dropsRef = useRef<Drop[]>([])
  const trailRef = useRef<{ x: number; y: number; life: number }[]>([])
  const slicingRef = useRef(false)
  const lastPtRef = useRef<{ x: number; y: number } | null>(null)
  const swipeHitsRef = useRef(0)

  const nextIdRef = useRef(1)
  const spawnTimerRef = useRef(0.5)
  const scoreRef = useRef(0)
  const missesRef = useRef(0)
  const overRef = useRef(false)
  const rafRef = useRef<number | null>(null)
  const lastFrameRef = useRef<number | null>(null)

  const endRun = (reason: string) => {
    if (overRef.current) return
    overRef.current = true
    setComboText(reason)
    setGameOver(true)
    klaySound.playBoom()
    const res = saveScore(gameMeta, scoreRef.current)
    setBestScore(res.bestScore)
    setIsNewBest(res.isNewBest)
  }

  const spawnWave = () => {
    const count = 1 + Math.floor(Math.random() * Math.min(4, 2 + scoreRef.current / 25))
    for (let i = 0; i < count; i++) {
      const isBomb = scoreRef.current >= 5 && Math.random() < 0.16
      const fruit = FRUITS[Math.floor(Math.random() * FRUITS.length)]
      const x = 45 + Math.random() * (W - 90)
      const targetX = W * 0.5 + (Math.random() - 0.5) * 110
      const vy = -(430 + Math.random() * 110)
      const vx = (targetX - x) * 0.72
      objectsRef.current.push({
        id: nextIdRef.current++,
        isBomb,
        fruit,
        x,
        y: H + 30 + i * 24,
        vx,
        vy,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 4,
        sliced: false,
      })
    }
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

      if (!overRef.current) {
        spawnTimerRef.current -= dt
        if (spawnTimerRef.current <= 0) {
          spawnWave()
          spawnTimerRef.current = Math.max(0.85, 1.8 - scoreRef.current * 0.006)
        }
      }

      const g = 520
      for (let i = objectsRef.current.length - 1; i >= 0; i--) {
        const o = objectsRef.current[i]
        o.x += o.vx * dt
        o.y += o.vy * dt
        o.vy += g * dt
        o.rot += o.vr * dt

        if (o.y > H + 55 && o.vy > 0) {
          if (!o.sliced && !o.isBomb && !overRef.current) {
            missesRef.current += 1
            setMisses(missesRef.current)
            klaySound.playTick(180, 0.07, 0.07)
            if (missesRef.current >= 3) endRun('3 fruits dropped!')
          }
          objectsRef.current.splice(i, 1)
        }
      }

      for (let i = halvesRef.current.length - 1; i >= 0; i--) {
        const h = halvesRef.current[i]
        h.x += h.vx * dt
        h.y += h.vy * dt
        h.vy += g * dt
        h.rot += h.vr * dt
        if (h.y > H + 55) halvesRef.current.splice(i, 1)
      }

      for (let i = dropsRef.current.length - 1; i >= 0; i--) {
        const d = dropsRef.current[i]
        d.x += d.vx * dt
        d.y += d.vy * dt
        d.vy += 260 * dt
        d.life -= dt * 1.8
        if (d.life <= 0) dropsRef.current.splice(i, 1)
      }

      for (let i = trailRef.current.length - 1; i >= 0; i--) {
        trailRef.current[i].life -= dt * 5
        if (trailRef.current[i].life <= 0) trailRef.current.splice(i, 1)
      }

      const c = canvasRef.current
      const ctx = c?.getContext('2d')
      if (c && ctx) {
        ctx.clearRect(0, 0, W, H)
        ctx.fillStyle = '#1e1612'
        ctx.fillRect(0, 0, W, H)

        // Subtle plank wood lines
        ctx.strokeStyle = 'rgba(255,255,255,0.04)'
        ctx.lineWidth = 2
        for (let y = 40; y < H; y += 52) {
          ctx.beginPath()
          ctx.moveTo(0, y)
          ctx.lineTo(W, y)
          ctx.stroke()
        }

        // Juice drops
        for (const d of dropsRef.current) {
          ctx.globalAlpha = Math.max(0, d.life)
          ctx.fillStyle = d.color
          ctx.beginPath()
          ctx.arc(d.x, d.y, 4, 0, Math.PI * 2)
          ctx.fill()
        }
        ctx.globalAlpha = 1

        // Halves
        for (const h of halvesRef.current) {
          ctx.save()
          ctx.translate(h.x, h.y)
          ctx.rotate(h.rot)
          ctx.beginPath()
          ctx.arc(0, 0, h.r, h.side === -1 ? Math.PI : 0, h.side === -1 ? 0 : Math.PI)
          ctx.closePath()
          ctx.fillStyle = h.color
          ctx.fill()
          ctx.beginPath()
          ctx.arc(0, 0, h.r * 0.8, h.side === -1 ? Math.PI : 0, h.side === -1 ? 0 : Math.PI)
          ctx.fillStyle = h.inner
          ctx.fill()
          ctx.restore()
        }

        // Whole flying items
        for (const o of objectsRef.current) {
          if (o.sliced) continue
          ctx.save()
          ctx.translate(o.x, o.y)
          ctx.rotate(o.rot)
          if (o.isBomb) {
            ctx.fillStyle = '#0f172a'
            ctx.beginPath()
            ctx.arc(0, 0, 21, 0, Math.PI * 2)
            ctx.fill()
            ctx.strokeStyle = '#ef4444'
            ctx.lineWidth = 3
            ctx.stroke()
            ctx.fillStyle = '#fde047'
            ctx.beginPath()
            ctx.arc(14, -18, 4.5, 0, Math.PI * 2)
            ctx.fill()
          } else {
            ctx.fillStyle = o.fruit.fill
            ctx.beginPath()
            ctx.arc(0, 0, o.fruit.r, 0, Math.PI * 2)
            ctx.fill()
            ctx.fillStyle = 'rgba(255,255,255,0.28)'
            ctx.beginPath()
            ctx.arc(-o.fruit.r * 0.3, -o.fruit.r * 0.3, o.fruit.r * 0.28, 0, Math.PI * 2)
            ctx.fill()
          }
          ctx.restore()
        }

        // Glowing Blade Swipe Trail
        if (trailRef.current.length > 1) {
          ctx.lineCap = 'round'
          for (let i = 1; i < trailRef.current.length; i++) {
            const p0 = trailRef.current[i - 1]
            const p1 = trailRef.current[i]
            ctx.strokeStyle = `rgba(224, 242, 254, ${p1.life})`
            ctx.lineWidth = 5 * p1.life
            ctx.beginPath()
            ctx.moveTo(p0.x, p0.y)
            ctx.lineTo(p1.x, p1.y)
            ctx.stroke()
          }
        }
      }

      rafRef.current = gameRaf(step)
    }

    rafRef.current = gameRaf(step)
    return () => {
      if (rafRef.current) cancelGameRaf(rafRef.current)
    }
  }, [])

  const canvasPt = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    return { x: ((e.clientX - r.left) * W) / r.width, y: ((e.clientY - r.top) * H) / r.height }
  }

  const processSwipe = (pt: { x: number; y: number }) => {
    if (!slicingRef.current || overRef.current || isGamePaused()) return
    const prev = lastPtRef.current
    lastPtRef.current = pt
    trailRef.current.push({ ...pt, life: 1 })
    if (!prev || Math.hypot(pt.x - prev.x, pt.y - prev.y) < 3) return

    for (let i = objectsRef.current.length - 1; i >= 0; i--) {
      const o = objectsRef.current[i]
      if (o.sliced) continue
      const hitR = o.isBomb ? 20 : o.fruit.r + 4
      if (distPointToSegment(o.x, o.y, prev.x, prev.y, pt.x, pt.y) <= hitR) {
        if (o.isBomb) {
          objectsRef.current.splice(i, 1)
          endRun('Sliced a Bomb!')
          return
        }
        o.sliced = true
        objectsRef.current.splice(i, 1)
        swipeHitsRef.current += 1
        scoreRef.current += 1
        if (swipeHitsRef.current >= 3) {
          const comboBonus = swipeHitsRef.current
          scoreRef.current += comboBonus
          setComboText(`${swipeHitsRef.current}x COMBO! +${comboBonus}`)
        } else {
          setComboText('')
        }
        setScore(scoreRef.current)
        klaySound.playTick(740 + swipeHitsRef.current * 60, 0.04, 0.06)

        halvesRef.current.push(
          { x: o.x, y: o.y, vx: o.vx - 70, vy: o.vy - 40, rot: o.rot, vr: -4, color: o.fruit.fill, inner: o.fruit.inner, r: o.fruit.r, side: -1 },
          { x: o.x, y: o.y, vx: o.vx + 70, vy: o.vy - 40, rot: o.rot, vr: 4, color: o.fruit.fill, inner: o.fruit.inner, r: o.fruit.r, side: 1 },
        )
        for (let k = 0; k < 8; k++) {
          const a = Math.random() * Math.PI * 2
          const spd = 60 + Math.random() * 140
          dropsRef.current.push({ x: o.x, y: o.y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, color: o.fruit.inner, life: 1 })
        }
      }
    }
  }

  const restart = () => {
    objectsRef.current = []
    halvesRef.current = []
    dropsRef.current = []
    trailRef.current = []
    scoreRef.current = 0
    missesRef.current = 0
    overRef.current = false
    spawnTimerRef.current = 0.4
    setScore(0)
    setMisses(0)
    setComboText('')
    setGameOver(false)
    setIsNewBest(false)
  }

  return (
    <GameLayout title={gameMeta.name} description={gameMeta.description} rules={gameMeta.rules}>
      <div className="max-w-sm mx-auto flex flex-col items-center gap-2.5 select-none">
        <div className="w-full flex items-center justify-between text-xs font-black px-2">
          <span className="text-amber-300 text-sm">Score: {score}</span>
          <span className="text-emerald-300">{comboText}</span>
          <span aria-label={`Missed ${misses} of 3`} className="text-rose-400">
            {'❌'.repeat(misses) + '🍉'.repeat(Math.max(0, 3 - misses))}
          </span>
        </div>

        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          aria-label="Ninja Fruit Slice board"
          className="w-full max-w-[340px] aspect-[340/400] rounded-2xl border-2 border-amber-400/25 shadow-2xl touch-none cursor-crosshair"
          onPointerDown={e => {
            e.currentTarget.setPointerCapture(e.pointerId)
            slicingRef.current = true
            swipeHitsRef.current = 0
            lastPtRef.current = canvasPt(e)
          }}
          onPointerMove={e => processSwipe(canvasPt(e))}
          onPointerUp={() => {
            slicingRef.current = false
            lastPtRef.current = null
          }}
          onPointerCancel={() => {
            slicingRef.current = false
            lastPtRef.current = null
          }}
        />
        <p className="text-xs text-slate-400 font-bold">Swipe rapidly across fruit — never hit 💣!</p>

        {gameOver && (
          <GameResult
            game={gameMeta}
            score={score}
            isWin={false}
            isNewBest={isNewBest}
            bestScore={bestScore}
            message={comboText || 'Dojo run finished!'}
            onRestart={restart}
          />
        )}
      </div>
    </GameLayout>
  )
}
