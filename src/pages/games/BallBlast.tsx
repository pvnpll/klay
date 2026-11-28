import { useEffect, useRef, useState } from 'react'
import { GameLayout } from '../../components/GameLayout'
import { GameResult } from '../../components/GameResult'
import { GAMES } from '../../data/games'
import { getStats, saveScore } from '../../utils/storage'
import { gameNow, gameRaf, cancelGameRaf, isGamePaused } from '../../utils/gameClock'
import { klaySound } from '../../utils/sound'

const gameMeta = GAMES.find(g => g.id === 'ball-blast')!

const W = 310
const H = 410
const COLS = 6
const CELL = 46
const PAD_X = (W - COLS * CELL) / 2
const DANGER_Y = 352

interface Block {
  r: number
  c: number
  hp: number
  isRing: boolean
}

interface Ball {
  x: number
  y: number
  vx: number
  vy: number
}

const COLORS = ['#38bdf8', '#818cf8', '#e879f9', '#fb7185', '#fb923c', '#facc15']

function generateRow(level: number): Block[] {
  const row: Block[] = []
  let hasBlock = false
  for (let c = 0; c < COLS; c++) {
    const roll = Math.random()
    if (roll < 0.16 && !row.some(b => b.isRing)) {
      row.push({ r: 0, c, hp: 1, isRing: true })
    } else if (roll < 0.62) {
      hasBlock = true
      const base = Math.max(1, level)
      row.push({ r: 0, c, hp: base + Math.floor(Math.random() * base), isRing: false })
    }
  }
  if (!hasBlock) row.push({ r: 0, c: Math.floor(Math.random() * COLS), hp: Math.max(1, level), isRing: false })
  return row
}

export default function BallBlast() {
  const [level, setLevel] = useState(1)
  const [ballCount, setBallCount] = useState(4)
  const [score, setScore] = useState(0)
  const [firing, setFiring] = useState(false)
  const [gameOver, setGameOver] = useState(false)
  const [bestScore, setBestScore] = useState<number | undefined>(() => getStats().bests[gameMeta.id])
  const [isNewBest, setIsNewBest] = useState(false)

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const shooterXRef = useRef(W / 2)
  const aimAngleRef = useRef(-Math.PI / 2)
  const draggingRef = useRef(false)
  const blocksRef = useRef<Block[]>(generateRow(1))
  const ballsRef = useRef<Ball[]>([])
  const queueRef = useRef(0)
  const queueTimerRef = useRef(0)
  const shotAngleRef = useRef(-Math.PI / 2)
  const levelRef = useRef(1)
  const ballCapRef = useRef(4)
  const scoreRef = useRef(0)
  const firingRef = useRef(false)
  const overRef = useRef(false)
  const rafRef = useRef<number | null>(null)
  const lastRef = useRef<number | null>(null)

  const advanceTurn = () => {
    firingRef.current = false
    setFiring(false)
    for (const b of blocksRef.current) b.r += 1
    if (blocksRef.current.some(b => !b.isRing && (b.r + 1) * CELL + 34 >= DANGER_Y)) {
      overRef.current = true
      setGameOver(true)
      klaySound.playBoom()
      const res = saveScore(gameMeta, scoreRef.current)
      setBestScore(res.bestScore)
      setIsNewBest(res.isNewBest)
      return
    }
    blocksRef.current = blocksRef.current.filter(b => (b.r + 1) * CELL + 34 < DANGER_Y)
    levelRef.current += 1
    setLevel(levelRef.current)
    blocksRef.current.push(...generateRow(levelRef.current))
  }

  const launchVolley = () => {
    if (overRef.current || firingRef.current || isGamePaused()) return
    firingRef.current = true
    setFiring(true)
    shotAngleRef.current = aimAngleRef.current
    queueRef.current = ballCapRef.current
    queueTimerRef.current = 0
  }

  useEffect(() => {
    lastRef.current = gameNow()
    const tick = (now: number) => {
      if (isGamePaused()) {
        lastRef.current = now
        rafRef.current = gameRaf(tick)
        return
      }
      const dt = Math.min((now - (lastRef.current ?? now)) / 1000, 0.032)
      lastRef.current = now

      if (firingRef.current && queueRef.current > 0) {
        queueTimerRef.current -= dt
        if (queueTimerRef.current <= 0) {
          queueTimerRef.current = 0.065
          queueRef.current -= 1
          const spd = 470
          ballsRef.current.push({
            x: shooterXRef.current,
            y: H - 24,
            vx: Math.cos(shotAngleRef.current) * spd,
            vy: Math.sin(shotAngleRef.current) * spd,
          })
          klaySound.playTick(680, 0.025, 0.04)
        }
      }

      if (firingRef.current) {
        const sub = 3
        const sdt = dt / sub
        const r = 5.5
        for (let s = 0; s < sub; s++) {
          for (let i = ballsRef.current.length - 1; i >= 0; i--) {
            const ball = ballsRef.current[i]
            ball.x += ball.vx * sdt
            ball.y += ball.vy * sdt

            if (ball.x - r < 4) {
              ball.x = 4 + r
              ball.vx = Math.abs(ball.vx)
            } else if (ball.x + r > W - 4) {
              ball.x = W - 4 - r
              ball.vx = -Math.abs(ball.vx)
            }
            if (ball.y - r < 4) {
              ball.y = 4 + r
              ball.vy = Math.abs(ball.vy)
            }

            if (ball.y > H - 14 && ball.vy > 0) {
              ballsRef.current.splice(i, 1)
              continue
            }

            // Block & +1 ring collision
            for (let bi = blocksRef.current.length - 1; bi >= 0; bi--) {
              const blk = blocksRef.current[bi]
              const bx = PAD_X + blk.c * CELL + 3
              const by = 28 + blk.r * CELL + 3
              const bw = CELL - 6
              const bh = CELL - 6

              if (blk.isRing) {
                const cx = bx + bw / 2
                const cy = by + bh / 2
                if (Math.hypot(ball.x - cx, ball.y - cy) < r + 12) {
                  blocksRef.current.splice(bi, 1)
                  ballCapRef.current += 1
                  setBallCount(ballCapRef.current)
                  klaySound.playChime(660)
                }
                continue
              }

              const clampX = Math.max(bx, Math.min(bx + bw, ball.x))
              const clampY = Math.max(by, Math.min(by + bh, ball.y))
              const dx = ball.x - clampX
              const dy = ball.y - clampY
              if (dx * dx + dy * dy <= r * r) {
                const centerX = bx + bw / 2
                const centerY = by + bh / 2
                const penX = bw / 2 + r - Math.abs(ball.x - centerX)
                const penY = bh / 2 + r - Math.abs(ball.y - centerY)
                if (penX < penY) {
                  const dirX = ball.x >= centerX ? 1 : -1
                  ball.x = centerX + dirX * (bw / 2 + r + 0.5)
                  ball.vx = dirX * Math.abs(ball.vx)
                } else {
                  const dirY = ball.y >= centerY ? 1 : -1
                  ball.y = centerY + dirY * (bh / 2 + r + 0.5)
                  ball.vy = dirY * Math.abs(ball.vy)
                }
                blk.hp -= 1
                scoreRef.current += 1
                setScore(scoreRef.current)
                klaySound.playTick(440 + (blk.hp % 8) * 35, 0.02, 0.04)
                if (blk.hp <= 0) blocksRef.current.splice(bi, 1)
                break
              }
            }
          }
        }

        if (queueRef.current === 0 && ballsRef.current.length === 0) {
          advanceTurn()
        }
      }

      // Draw Board
      const c = canvasRef.current
      const ctx = c?.getContext('2d')
      if (c && ctx) {
        ctx.clearRect(0, 0, W, H)
        ctx.fillStyle = '#090d1f'
        ctx.fillRect(0, 0, W, H)

        // Danger Line
        ctx.strokeStyle = 'rgba(244,63,94,0.45)'
        ctx.setLineDash([5, 5])
        ctx.beginPath()
        ctx.moveTo(0, DANGER_Y)
        ctx.lineTo(W, DANGER_Y)
        ctx.stroke()
        ctx.setLineDash([])

        // Numbered Blocks & +1 Rings
        for (const blk of blocksRef.current) {
          const bx = PAD_X + blk.c * CELL + 3
          const by = 28 + blk.r * CELL + 3
          const sz = CELL - 6
          if (blk.isRing) {
            ctx.strokeStyle = '#34d399'
            ctx.lineWidth = 3
            ctx.beginPath()
            ctx.arc(bx + sz / 2, by + sz / 2, 11, 0, Math.PI * 2)
            ctx.stroke()
            ctx.fillStyle = '#a7f3d0'
            ctx.font = 'bold 10px sans-serif'
            ctx.textAlign = 'center'
            ctx.textBaseline = 'middle'
            ctx.fillText('+1', bx + sz / 2, by + sz / 2 + 0.5)
          } else {
            ctx.fillStyle = COLORS[(blk.hp - 1) % COLORS.length]
            ctx.beginPath()
            ctx.roundRect(bx, by, sz, sz, 7)
            ctx.fill()
            ctx.fillStyle = '#0f172a'
            ctx.font = '900 14px sans-serif'
            ctx.textAlign = 'center'
            ctx.textBaseline = 'middle'
            ctx.fillText(String(blk.hp), bx + sz / 2, by + sz / 2 + 1)
          }
        }

        // Aim line when idle
        if (!firingRef.current && !overRef.current) {
          ctx.strokeStyle = 'rgba(255,255,255,0.45)'
          ctx.setLineDash([4, 4])
          ctx.lineWidth = 2
          ctx.beginPath()
          ctx.moveTo(shooterXRef.current, H - 24)
          ctx.lineTo(
            shooterXRef.current + Math.cos(aimAngleRef.current) * 190,
            H - 24 + Math.sin(aimAngleRef.current) * 190,
          )
          ctx.stroke()
          ctx.setLineDash([])
        }

        // Balls
        ctx.fillStyle = '#f8fafc'
        for (const ball of ballsRef.current) {
          ctx.beginPath()
          ctx.arc(ball.x, ball.y, 5.5, 0, Math.PI * 2)
          ctx.fill()
        }

        // Shooter Cannon
        ctx.fillStyle = '#38bdf8'
        ctx.beginPath()
        ctx.arc(shooterXRef.current, H - 24, 10, 0, Math.PI * 2)
        ctx.fill()
      }

      rafRef.current = gameRaf(tick)
    }

    rafRef.current = gameRaf(tick)
    return () => {
      if (rafRef.current) cancelGameRaf(rafRef.current)
    }
  }, [])

  const launchRef = useRef(launchVolley)
  useEffect(() => {
    launchRef.current = launchVolley
  })

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isGamePaused() || document.querySelector('dialog[open]') || overRef.current) return
      const tag = (e.target as HTMLElement | null)?.tagName
      if (e.code === 'Space' && (tag === 'BUTTON' || tag === 'A' || tag === 'INPUT')) return
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault()
        aimAngleRef.current = Math.max(-Math.PI + 0.2, aimAngleRef.current - 0.1)
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault()
        aimAngleRef.current = Math.min(-0.2, aimAngleRef.current + 0.1)
      } else if (e.code === 'Space') {
        e.preventDefault()
        launchRef.current()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const updateAim = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const px = ((e.clientX - r.left) * W) / r.width
    const py = ((e.clientY - r.top) * H) / r.height
    const dy = py - (H - 24)
    const dx = px - shooterXRef.current
    if (dy >= 0) {
      aimAngleRef.current = dx < 0 ? -Math.PI + 0.2 : -0.2
    } else {
      const ang = Math.atan2(dy, dx)
      aimAngleRef.current = Math.max(-Math.PI + 0.2, Math.min(-0.2, ang))
    }
  }

  const restart = () => {
    blocksRef.current = generateRow(1)
    ballsRef.current = []
    queueRef.current = 0
    levelRef.current = 1
    ballCapRef.current = 4
    scoreRef.current = 0
    firingRef.current = false
    overRef.current = false
    setLevel(1)
    setBallCount(4)
    setScore(0)
    setFiring(false)
    setGameOver(false)
    setIsNewBest(false)
  }

  return (
    <GameLayout title={gameMeta.name} description={gameMeta.description} rules={gameMeta.rules}>
      <div className="max-w-sm mx-auto flex flex-col items-center gap-2.5 select-none">
        <div className="w-full flex items-center justify-between text-xs font-black px-2">
          <span className="text-sky-300">Wave {level}</span>
          <span className="text-white tabular-nums">Score: {score}</span>
          <span className="text-emerald-300">● {ballCount} balls</span>
        </div>

        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          aria-label="Ball Blast neon field"
          className="w-full max-w-[310px] aspect-[310/410] rounded-2xl border-2 border-sky-400/30 shadow-2xl touch-none cursor-crosshair"
          onPointerDown={e => {
            e.currentTarget.setPointerCapture(e.pointerId)
            draggingRef.current = true
            updateAim(e)
          }}
          onPointerMove={e => {
            if (draggingRef.current) updateAim(e)
          }}
          onPointerUp={e => {
            if (!draggingRef.current) return
            draggingRef.current = false
            updateAim(e)
            launchVolley()
          }}
          onPointerCancel={() => {
            draggingRef.current = false
          }}
        />

        {firing ? (
          <button
            type="button"
            onClick={() => {
              queueRef.current = 0
              ballsRef.current = []
              advanceTurn()
            }}
            className="px-4 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-bold text-slate-300"
          >
            Recall Balls ⏬
          </button>
        ) : (
          <p className="text-xs text-slate-400 font-bold">Drag aim &amp; release to launch {ballCount} balls!</p>
        )}

        {gameOver && (
          <GameResult
            game={gameMeta}
            score={score}
            isWin={false}
            isNewBest={isNewBest}
            bestScore={bestScore}
            message={`Reached Wave ${level}!`}
            onRestart={restart}
          />
        )}
      </div>
    </GameLayout>
  )
}
