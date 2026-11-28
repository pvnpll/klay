import { useEffect, useRef, useState } from 'react'
import confetti from 'canvas-confetti'
import { GameLayout } from '../../components/GameLayout'
import { GameResult } from '../../components/GameResult'
import { GAMES } from '../../data/games'
import { getStats, saveScore } from '../../utils/storage'
import { gameNow, gameRaf, cancelGameRaf, isGamePaused } from '../../utils/gameClock'
import { klaySound } from '../../utils/sound'

const gameMeta = GAMES.find(g => g.id === 'lilypad-frenzy')!

const W = 320
const H = 390
const FROG_X = W / 2
const FROG_Y = H / 2 + 12
const MARBLE_R = 11
const COLORS = ['#ef4444', '#38bdf8', '#facc15', '#a855f7']

function rawSpiralPoint(rawT: number): { x: number; y: number } {
  const maxTheta = Math.PI * 5.2
  const theta = rawT * maxTheta
  const r = 148 * (1 - rawT * 0.72)
  return {
    x: FROG_X + Math.cos(theta - Math.PI / 2) * r,
    y: FROG_Y + Math.sin(theta - Math.PI / 2) * r * 1.12,
  }
}

const SPIRAL_LUT: { rawT: number; arc: number; x: number; y: number }[] = (() => {
  const steps = 220
  const out: { rawT: number; arc: number; x: number; y: number }[] = []
  let total = 0
  let prev = rawSpiralPoint(0)
  for (let i = 0; i <= steps; i++) {
    const rawT = i / steps
    const p = rawSpiralPoint(rawT)
    if (i > 0) total += Math.hypot(p.x - prev.x, p.y - prev.y)
    out.push({ rawT, arc: total, x: p.x, y: p.y })
    prev = p
  }
  for (const pt of out) pt.arc /= total || 1
  return out
})()

const TOTAL_SPIRAL_LEN = (() => {
  let total = 0
  let prev = rawSpiralPoint(0)
  for (let i = 1; i <= 220; i++) {
    const p = rawSpiralPoint(i / 220)
    total += Math.hypot(p.x - prev.x, p.y - prev.y)
    prev = p
  }
  return total || 1800
})()

const MARBLE_GAP_T = (MARBLE_R * 2.04) / TOTAL_SPIRAL_LEN

// Arc-length parameterized spiral starting outer edge (t=0) winding uniformly to pit (t=1)
function spiralPoint(t: number): { x: number; y: number } {
  const clamped = Math.max(0, Math.min(1, t))
  let lo = 0
  let hi = SPIRAL_LUT.length - 1
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1
    if (SPIRAL_LUT[mid].arc <= clamped) lo = mid
    else hi = mid
  }
  const a = SPIRAL_LUT[lo]
  const b = SPIRAL_LUT[hi]
  const span = b.arc - a.arc || 1
  const frac = (clamped - a.arc) / span
  return { x: a.x + (b.x - a.x) * frac, y: a.y + (b.y - a.y) * frac }
}

interface TrackMarble {
  color: string
  t: number // normalized arc-length parameter [0..1]
}

interface ShotMarble {
  x: number
  y: number
  vx: number
  vy: number
  color: string
}

function createChain(count: number): TrackMarble[] {
  const chain: TrackMarble[] = []
  let t = 0.03
  for (let i = 0; i < count; i++) {
    const c = COLORS[Math.floor(Math.random() * COLORS.length)]
    chain.push({ color: c, t })
    t += MARBLE_GAP_T
  }
  return chain
}

export default function LilyPadFrenzy() {
  const [score, setScore] = useState(0)
  const [level, setLevel] = useState(1)
  const [ammo, setAmmo] = useState<[string, string]>(() => [
    COLORS[Math.floor(Math.random() * COLORS.length)],
    COLORS[Math.floor(Math.random() * COLORS.length)],
  ])
  const [gameOver, setGameOver] = useState(false)
  const [bestScore, setBestScore] = useState<number | undefined>(() => getStats().bests[gameMeta.id])
  const [isNewBest, setIsNewBest] = useState(false)

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const chainRef = useRef<TrackMarble[]>(createChain(14))
  const shotRef = useRef<ShotMarble | null>(null)
  const aimAngleRef = useRef(-Math.PI / 2)
  const ammoRef = useRef<[string, string]>(ammo)
  const levelRef = useRef(1)
  const scoreRef = useRef(0)
  const overRef = useRef(false)
  const rafRef = useRef<number | null>(null)
  const lastRef = useRef<number | null>(null)

  const pickColor = () => {
    const activeColors = Array.from(new Set(chainRef.current.map(m => m.color)))
    const pool = activeColors.length ? activeColors : COLORS
    return pool[Math.floor(Math.random() * pool.length)]
  }

  const endGame = () => {
    if (overRef.current) return
    overRef.current = true
    setGameOver(true)
    klaySound.playBoom()
    const saved = saveScore(gameMeta, scoreRef.current)
    setBestScore(saved.bestScore)
    setIsNewBest(saved.isNewBest)
  }

  const shootMarble = () => {
    if (overRef.current || shotRef.current || isGamePaused()) return
    const speed = 520
    shotRef.current = {
      x: FROG_X + Math.cos(aimAngleRef.current) * 20,
      y: FROG_Y + Math.sin(aimAngleRef.current) * 20,
      vx: Math.cos(aimAngleRef.current) * speed,
      vy: Math.sin(aimAngleRef.current) * speed,
      color: ammoRef.current[0],
    }
    const nextAmmo: [string, string] = [ammoRef.current[1], pickColor()]
    ammoRef.current = nextAmmo
    setAmmo(nextAmmo)
    klaySound.playTick(600, 0.035, 0.06)
  }

  useEffect(() => {
    const popMatchesAt = (idx: number, combo = 1) => {
      const chain = chainRef.current
      if (idx < 0 || idx >= chain.length) return
      const targetColor = chain[idx].color
      let left = idx
      let right = idx
      while (
        left > 0 &&
        chain[left - 1].color === targetColor &&
        chain[left].t - chain[left - 1].t <= MARBLE_GAP_T * 1.45
      ) {
        left--
      }
      while (
        right < chain.length - 1 &&
        chain[right + 1].color === targetColor &&
        chain[right + 1].t - chain[right].t <= MARBLE_GAP_T * 1.45
      ) {
        right++
      }
      const run = right - left + 1
      if (run >= 3) {
        chain.splice(left, run)
        scoreRef.current += run * 15 * combo
        setScore(scoreRef.current)
        klaySound.playChime(440 + combo * 90)
        // Chain pop when gap closes within contact distance and colors match
        if (
          left > 0 &&
          left < chain.length &&
          chain[left - 1].color === chain[left].color &&
          chain[left].t - chain[left - 1].t <= MARBLE_GAP_T * 1.45
        ) {
          popMatchesAt(left, combo + 1)
        }
      }
    }

    lastRef.current = gameNow()
    const tick = (now: number) => {
      if (isGamePaused()) {
        lastRef.current = now
        rafRef.current = gameRaf(tick)
        return
      }
      const dt = Math.min((now - (lastRef.current ?? now)) / 1000, 0.032)
      lastRef.current = now

      if (!overRef.current) {
        const chain = chainRef.current
        const speedT = (42 + levelRef.current * 8) / TOTAL_SPIRAL_LEN
        if (chain.length > 0) {
          chain[0].t += speedT * dt
          // Even arc-length spacing + attraction across gaps
          for (let i = 1; i < chain.length; i++) {
            const dtGap = chain[i].t - chain[i - 1].t
            if (dtGap < MARBLE_GAP_T) {
              chain[i].t = chain[i - 1].t + MARBLE_GAP_T
            } else if (dtGap > MARBLE_GAP_T * 1.2) {
              const pull = chain[i].color === chain[i - 1].color ? 6 : 2.5
              chain[i].t -= Math.min(dtGap - MARBLE_GAP_T, speedT * dt * pull)
            }
          }
          if (chain[chain.length - 1].t >= 0.96) {
            endGame()
          }
        } else {
          // Level cleared!
          const nextLvl = levelRef.current + 1
          levelRef.current = nextLvl
          setLevel(nextLvl)
          scoreRef.current += 100
          setScore(scoreRef.current)
          confetti({ particleCount: 70, spread: 60 })
          klaySound.playChime(659)
          chainRef.current = createChain(Math.min(26, 13 + nextLvl * 2))
        }

        // Move flying shot marble & detect hit along track
        const shot = shotRef.current
        if (shot) {
          shot.x += shot.vx * dt
          shot.y += shot.vy * dt
          if (shot.x < -20 || shot.x > W + 20 || shot.y < -20 || shot.y > H + 20) {
            shotRef.current = null
          } else {
            for (let i = 0; i < chain.length; i++) {
              const mp = spiralPoint(chain[i].t)
              if (Math.hypot(shot.x - mp.x, shot.y - mp.y) <= MARBLE_R * 2) {
                const insertedT = chain[i].t
                chain.splice(i, 0, { color: shot.color, t: insertedT })
                for (let k = i + 1; k < chain.length; k++) {
                  chain[k].t = Math.max(chain[k].t, chain[k - 1].t + MARBLE_GAP_T)
                }
                shotRef.current = null
                klaySound.playTick(480, 0.035, 0.06)
                popMatchesAt(i)
                break
              }
            }
          }
        }
      }

      // Render pond & frog
      const c = canvasRef.current
      const ctx = c?.getContext('2d')
      if (c && ctx) {
        ctx.clearRect(0, 0, W, H)
        ctx.fillStyle = '#063d34'
        ctx.fillRect(0, 0, W, H)

        // Spiral groove track
        ctx.strokeStyle = 'rgba(0,0,0,0.35)'
        ctx.lineWidth = 14
        ctx.beginPath()
        for (let t = 0; t <= 0.97; t += 0.02) {
          const p = spiralPoint(t)
          if (t === 0) ctx.moveTo(p.x, p.y)
          else ctx.lineTo(p.x, p.y)
        }
        ctx.stroke()

        // Whirlpool pit at end (t=0.97)
        const pit = spiralPoint(0.97)
        ctx.fillStyle = '#020617'
        ctx.beginPath()
        ctx.arc(pit.x, pit.y, 16, 0, Math.PI * 2)
        ctx.fill()
        ctx.strokeStyle = '#f43f5e'
        ctx.lineWidth = 2.5
        ctx.stroke()

        // Chain marbles
        for (const m of chainRef.current) {
          const p = spiralPoint(m.t)
          ctx.beginPath()
          ctx.arc(p.x, p.y, MARBLE_R, 0, Math.PI * 2)
          ctx.fillStyle = m.color
          ctx.fill()
          ctx.fillStyle = 'rgba(255,255,255,0.35)'
          ctx.beginPath()
          ctx.arc(p.x - 3, p.y - 3, 3, 0, Math.PI * 2)
          ctx.fill()
        }

        // Flying shot
        if (shotRef.current) {
          ctx.beginPath()
          ctx.arc(shotRef.current.x, shotRef.current.y, MARBLE_R, 0, Math.PI * 2)
          ctx.fillStyle = shotRef.current.color
          ctx.fill()
        }

        // Aim indicator line
        ctx.strokeStyle = 'rgba(255,255,255,0.28)'
        ctx.setLineDash([4, 5])
        ctx.beginPath()
        ctx.moveTo(FROG_X, FROG_Y)
        ctx.lineTo(FROG_X + Math.cos(aimAngleRef.current) * 90, FROG_Y + Math.sin(aimAngleRef.current) * 90)
        ctx.stroke()
        ctx.setLineDash([])

        // Central Lily Pad + Frog turret
        ctx.fillStyle = '#15803d'
        ctx.beginPath()
        ctx.arc(FROG_X, FROG_Y, 24, 0, Math.PI * 2)
        ctx.fill()
        ctx.save()
        ctx.translate(FROG_X, FROG_Y)
        ctx.rotate(aimAngleRef.current + Math.PI / 2)
        ctx.fillStyle = '#4ade80'
        ctx.beginPath()
        ctx.arc(0, 0, 14, 0, Math.PI * 2)
        ctx.fill()
        // Next marble loaded in frog mouth
        ctx.fillStyle = ammoRef.current[0]
        ctx.beginPath()
        ctx.arc(0, -14, 8, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      }

      rafRef.current = gameRaf(tick)
    }

    rafRef.current = gameRaf(tick)
    return () => {
      if (rafRef.current) cancelGameRaf(rafRef.current)
    }
  }, [])

  const updateAim = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const px = ((e.clientX - r.left) * W) / r.width
    const py = ((e.clientY - r.top) * H) / r.height
    aimAngleRef.current = Math.atan2(py - FROG_Y, px - FROG_X)
  }

  const swapAmmo = () => {
    const swapped: [string, string] = [ammoRef.current[1], ammoRef.current[0]]
    ammoRef.current = swapped
    setAmmo(swapped)
    klaySound.playTick(400)
  }

  const swapRef = useRef(swapAmmo)
  useEffect(() => {
    swapRef.current = swapAmmo
  })

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isGamePaused() || document.querySelector('dialog[open]') || overRef.current) return
      const tag = (e.target as HTMLElement | null)?.tagName
      if (e.code === 'Space' && tag !== 'BUTTON' && tag !== 'A' && tag !== 'INPUT') {
        e.preventDefault()
        swapRef.current()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const restart = () => {
    chainRef.current = createChain(14)
    shotRef.current = null
    aimAngleRef.current = -Math.PI / 2
    const freshAmmo: [string, string] = [
      COLORS[Math.floor(Math.random() * COLORS.length)],
      COLORS[Math.floor(Math.random() * COLORS.length)],
    ]
    ammoRef.current = freshAmmo
    setAmmo(freshAmmo)
    levelRef.current = 1
    scoreRef.current = 0
    overRef.current = false
    setLevel(1)
    setScore(0)
    setGameOver(false)
    setIsNewBest(false)
  }

  return (
    <GameLayout title={gameMeta.name} description={gameMeta.description} rules={gameMeta.rules}>
      <div className="max-w-sm mx-auto flex flex-col items-center gap-2.5 select-none">
        <div className="w-full flex items-center justify-between text-xs font-black px-2">
          <span className="text-emerald-300">Level {level}</span>
          <span className="text-white tabular-nums">Score: {score}</span>
          <button
            type="button"
            onClick={swapAmmo}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 border border-white/15"
          >
            Next:
            <span className="inline-block w-3 h-3 rounded-full" style={{ backgroundColor: ammo[1] }} />
          </button>
        </div>

        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          aria-label="Lily Pad Frenzy pond"
          className="w-full max-w-[320px] aspect-[320/390] rounded-2xl border-2 border-emerald-400/35 shadow-2xl touch-none cursor-crosshair"
          onPointerMove={updateAim}
          onContextMenu={e => {
            e.preventDefault()
            swapAmmo()
          }}
          onPointerDown={e => {
            if (e.button === 2) return
            updateAim(e)
            shootMarble()
          }}
        />
        <p className="text-xs text-slate-400 font-bold">Tap pond to shoot matching 3+ marble chains!</p>

        {gameOver && (
          <GameResult
            game={gameMeta}
            score={score}
            isWin={false}
            isNewBest={isNewBest}
            bestScore={bestScore}
            message="The marbles reached the pit!"
            onRestart={restart}
          />
        )}
      </div>
    </GameLayout>
  )
}
