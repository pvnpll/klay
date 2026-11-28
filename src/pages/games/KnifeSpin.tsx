import { useEffect, useRef, useState } from 'react'
import confetti from 'canvas-confetti'
import { GameLayout } from '../../components/GameLayout'
import { GameResult } from '../../components/GameResult'
import { GAMES } from '../../data/games'
import { getStats, saveScore } from '../../utils/storage'
import { gameNow, gameRaf, cancelGameRaf, isGamePaused } from '../../utils/gameClock'
import { klaySound } from '../../utils/sound'

const gameMeta = GAMES.find(g => g.id === 'knife-spin')!

const W = 320
const H = 420
const CX = W / 2
const CY = 148
const WHEEL_R = 64
const KNIFE_LEN = 46

interface StuckItem {
  angle: number // local wheel angle
  type: 'knife' | 'fruit'
}

const BOSS_NAMES = ['Oak Guardian', 'Crimson Rotor', 'Iron Lotus', 'Golden Crown']

function createStage(stage: number) {
  const isBoss = stage % 5 === 0
  const targetKnives = isBoss ? Math.min(12, 7 + Math.floor(stage / 5)) : Math.min(11, 5 + Math.floor(stage / 2))
  const preStuck: StuckItem[] = []

  // Obstacle pre-stuck blades on later stages
  const obstacleCount = stage >= 2 ? Math.min(4, Math.floor((stage - 1) / 2)) : 0
  for (let i = 0; i < obstacleCount; i++) {
    preStuck.push({ angle: (i * Math.PI * 2) / obstacleCount + 0.4, type: 'knife' })
  }

  // Rim bonus apples positioned safely away from obstacle blades
  const fruitCount = isBoss ? 2 : stage % 2 === 0 ? 1 : 2
  for (let f = 0; f < fruitCount; f++) {
    const cand = (f * Math.PI) + 1.15
    if (!preStuck.some(p => Math.abs(Math.atan2(Math.sin(p.angle - cand), Math.cos(p.angle - cand))) < 0.35)) {
      preStuck.push({ angle: cand, type: 'fruit' })
    }
  }

  return {
    isBoss,
    bossName: isBoss ? BOSS_NAMES[(Math.floor(stage / 5) - 1) % BOSS_NAMES.length] : null,
    targetKnives,
    preStuck,
  }
}

export default function KnifeSpin() {
  const [stage, setStage] = useState(1)
  const [score, setScore] = useState(0)
  const [knivesLeft, setKnivesLeft] = useState(() => createStage(1).targetKnives)
  const [gameOver, setGameOver] = useState(false)
  const [bestScore, setBestScore] = useState<number | undefined>(() => getStats().bests[gameMeta.id])
  const [isNewBest, setIsNewBest] = useState(false)
  const [banner, setBanner] = useState('Stage 1')

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const wheelAngleRef = useRef(0)
  const itemsRef = useRef<StuckItem[]>(createStage(1).preStuck)
  const flyingKnifeYRef = useRef<number | null>(null)
  const deflectRef = useRef<{ x: number; y: number; vx: number; vy: number; rot: number } | null>(null)
  const stageRef = useRef(1)
  const scoreRef = useRef(0)
  const leftRef = useRef(createStage(1).targetKnives)
  const overRef = useRef(false)
  const flashRef = useRef(0)
  const rafRef = useRef<number | null>(null)
  const lastRef = useRef<number | null>(null)

  const initStage = (s: number) => {
    const cfg = createStage(s)
    stageRef.current = s
    leftRef.current = cfg.targetKnives
    itemsRef.current = cfg.preStuck
    flyingKnifeYRef.current = null
    deflectRef.current = null
    setStage(s)
    setKnivesLeft(cfg.targetKnives)
    setBanner(cfg.bossName ? `BOSS STAGE ${s}: ${cfg.bossName}` : `Stage ${s}`)
  }

  const finishGame = () => {
    if (overRef.current) return
    overRef.current = true
    setGameOver(true)
    klaySound.playBoom()
    const res = saveScore(gameMeta, scoreRef.current)
    setBestScore(res.bestScore)
    setIsNewBest(res.isNewBest)
  }

  const throwKnife = () => {
    if (overRef.current || isGamePaused() || flyingKnifeYRef.current !== null || deflectRef.current !== null) return
    if (leftRef.current <= 0) return
    flyingKnifeYRef.current = H - 56
    klaySound.playTick(540, 0.035, 0.06)
  }

  const drawKnife = (ctx: CanvasRenderingContext2D, x: number, y: number, angleRad: number) => {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angleRad)
    // Steel blade
    ctx.fillStyle = '#e2e8f0'
    ctx.beginPath()
    ctx.moveTo(0, -KNIFE_LEN)
    ctx.lineTo(5, -KNIFE_LEN + 24)
    ctx.lineTo(-5, -KNIFE_LEN + 24)
    ctx.closePath()
    ctx.fill()
    // Leather grip handle
    ctx.fillStyle = '#92400e'
    ctx.beginPath()
    ctx.roundRect(-4, -KNIFE_LEN + 24, 8, 22, 3)
    ctx.fill()
    ctx.fillStyle = '#fbbf24'
    ctx.fillRect(-6, -KNIFE_LEN + 23, 12, 3)
    ctx.restore()
  }

  useEffect(() => {
    lastRef.current = gameNow()
    const loop = (now: number) => {
      if (isGamePaused()) {
        lastRef.current = now
        rafRef.current = gameRaf(loop)
        return
      }
      const dt = Math.min((now - (lastRef.current ?? now)) / 1000, 0.032)
      lastRef.current = now

      const s = stageRef.current
      const isBoss = s % 5 === 0
      // Variable rotational rhythm on higher stages
      const tSec = now / 1000
      const baseSpeed = 1.7 + Math.min(2.2, s * 0.14)
      const wave =
        s === 1
          ? baseSpeed
          : isBoss
          ? baseSpeed * (0.65 + 0.9 * Math.sin(tSec * 2.1))
          : s % 3 === 0
          ? Math.sin(tSec * 1.4) * (baseSpeed + 0.5)
          : baseSpeed * (s % 2 === 0 ? -1 : 1) * (0.8 + 0.35 * Math.cos(tSec * 2.4))

      if (!overRef.current) {
        wheelAngleRef.current += wave * dt
      }

      if (flashRef.current > 0) flashRef.current = Math.max(0, flashRef.current - dt * 4)

      // Update deflected knife animation
      if (deflectRef.current) {
        deflectRef.current.x += deflectRef.current.vx * dt
        deflectRef.current.y += deflectRef.current.vy * dt
        deflectRef.current.vy += 900 * dt
        deflectRef.current.rot += 12 * dt
        if (deflectRef.current.y > H + 80) {
          deflectRef.current = null
          finishGame()
        }
      }

      // Advance thrown knife
      if (flyingKnifeYRef.current !== null) {
        flyingKnifeYRef.current -= 1150 * dt
        const impactTipY = CY + WHEEL_R - 12
        if (flyingKnifeYRef.current - KNIFE_LEN <= impactTipY) {
          // Knife hits bottom rim of wheel -> global hit angle is Math.PI/2 (local = PI/2 - wheelAngle)
          const hitLocalAngle = Math.PI / 2 - wheelAngleRef.current
          // Check fruit bonus hits first
          for (let i = itemsRef.current.length - 1; i >= 0; i--) {
            const it = itemsRef.current[i]
            if (it.type === 'fruit') {
              const diff = Math.abs(Math.atan2(Math.sin(it.angle - hitLocalAngle), Math.cos(it.angle - hitLocalAngle)))
              if (diff < 0.28) {
                itemsRef.current.splice(i, 1)
                scoreRef.current += 15
                setScore(scoreRef.current)
                klaySound.playChime(780)
              }
            }
          }

          // Check blade collision
          const collided = itemsRef.current.some(it => {
            if (it.type !== 'knife') return false
            const diff = Math.abs(Math.atan2(Math.sin(it.angle - hitLocalAngle), Math.cos(it.angle - hitLocalAngle)))
            return diff < 0.21
          })

          flyingKnifeYRef.current = null
          if (collided) {
            deflectRef.current = { x: CX, y: impactTipY + KNIFE_LEN + 8, vx: 130, vy: 180, rot: 0.4 }
            klaySound.playBoom()
          } else {
            itemsRef.current.push({ angle: hitLocalAngle, type: 'knife' })
            flashRef.current = 1
            scoreRef.current += 10
            leftRef.current -= 1
            setScore(scoreRef.current)
            setKnivesLeft(leftRef.current)
            klaySound.playTick(320, 0.05, 0.08)

            if (leftRef.current <= 0) {
              scoreRef.current += 25 * (isBoss ? 2 : 1)
              setScore(scoreRef.current)
              if (isBoss) confetti({ particleCount: 70, spread: 60 })
              klaySound.playChime(587)
              initStage(s + 1)
            }
          }
        }
      }

      // Render Frame
      const c = canvasRef.current
      const ctx = c?.getContext('2d')
      if (c && ctx) {
        ctx.clearRect(0, 0, W, H)
        ctx.fillStyle = '#0f172a'
        ctx.fillRect(0, 0, W, H)

        // Embedded knives & rim fruits rotating with wheel (knives protrude outward from log rim)
        for (const it of itemsRef.current) {
          const wa = it.angle + wheelAngleRef.current
          if (it.type === 'fruit') {
            const fx = CX + Math.cos(wa) * (WHEEL_R + 12)
            const fy = CY + Math.sin(wa) * (WHEEL_R + 12)
            ctx.fillStyle = '#f43f5e'
            ctx.beginPath()
            ctx.arc(fx, fy, 9, 0, Math.PI * 2)
            ctx.fill()
            ctx.fillStyle = '#4ade80'
            ctx.fillRect(fx - 1, fy - 12, 3, 5)
          } else {
            const bx = CX + Math.cos(wa) * (WHEEL_R + KNIFE_LEN - 12)
            const by = CY + Math.sin(wa) * (WHEEL_R + KNIFE_LEN - 12)
            drawKnife(ctx, bx, by, wa - Math.PI / 2)
          }
        }

        // Wooden Target Log
        ctx.save()
        ctx.translate(CX, CY - flashRef.current * 4)
        ctx.rotate(wheelAngleRef.current)
        ctx.beginPath()
        ctx.arc(0, 0, WHEEL_R, 0, Math.PI * 2)
        ctx.fillStyle = isBoss ? '#7f1d1d' : '#78350f'
        ctx.fill()
        ctx.lineWidth = 5
        ctx.strokeStyle = isBoss ? '#fbbf24' : '#451a03'
        ctx.stroke()
        // Inner wood grain ring
        ctx.beginPath()
        ctx.arc(0, 0, WHEEL_R * 0.65, 0, Math.PI * 2)
        ctx.fillStyle = isBoss ? '#991b1b' : '#d97706'
        ctx.fill()
        ctx.beginPath()
        ctx.arc(0, 0, 14, 0, Math.PI * 2)
        ctx.fillStyle = '#fde68a'
        ctx.fill()
        ctx.restore()

        // Ready waiting knife OR flying knife OR deflected knife
        if (deflectRef.current) {
          drawKnife(ctx, deflectRef.current.x, deflectRef.current.y, deflectRef.current.rot)
        } else if (flyingKnifeYRef.current !== null) {
          drawKnife(ctx, CX, flyingKnifeYRef.current, 0)
        } else if (!overRef.current && leftRef.current > 0) {
          drawKnife(ctx, CX, H - 30, 0)
        }

        // Knife stack indicator on bottom-left
        for (let i = 0; i < leftRef.current; i++) {
          ctx.fillStyle = i === 0 ? '#fbbf24' : 'rgba(255,255,255,0.4)'
          ctx.fillRect(16, H - 22 - i * 10, 16, 4)
        }
      }

      rafRef.current = gameRaf(loop)
    }

    rafRef.current = gameRaf(loop)
    return () => {
      if (rafRef.current) cancelGameRaf(rafRef.current)
    }
  }, [])

  const throwRef = useRef(throwKnife)
  useEffect(() => {
    throwRef.current = throwKnife
  })

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isGamePaused() || document.querySelector('dialog[open]')) return
      const tag = (e.target as HTMLElement | null)?.tagName
      if (e.code === 'Space' && (tag === 'BUTTON' || tag === 'A' || tag === 'INPUT')) return
      if (e.code === 'Space' || e.code === 'ArrowUp') {
        e.preventDefault()
        throwRef.current()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const restart = () => {
    overRef.current = false
    scoreRef.current = 0
    setScore(0)
    setGameOver(false)
    setIsNewBest(false)
    initStage(1)
  }

  return (
    <GameLayout title={gameMeta.name} description={gameMeta.description} rules={gameMeta.rules}>
      <div className="max-w-sm mx-auto flex flex-col items-center gap-3 select-none">
        <div className="w-full flex items-center justify-between text-xs font-black px-2">
          <span className={stage % 5 === 0 ? 'text-amber-300' : 'text-sky-300'}>{banner}</span>
          <span className="text-white tabular-nums">Score: {score} · 🔪 {knivesLeft}</span>
        </div>

        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          aria-label="Knife Spin target canvas"
          onPointerDown={e => {
            e.preventDefault()
            throwKnife()
          }}
          className="w-full max-w-[320px] aspect-[320/420] rounded-2xl border-2 border-white/15 shadow-2xl touch-none cursor-pointer"
        />

        <p className="text-xs text-slate-400 font-bold">Tap screen or press Space to throw</p>

        {gameOver && (
          <GameResult
            game={gameMeta}
            score={score}
            isWin={false}
            isNewBest={isNewBest}
            bestScore={bestScore}
            message={`Reached Stage ${stage}!`}
            onRestart={restart}
          />
        )}
      </div>
    </GameLayout>
  )
}
