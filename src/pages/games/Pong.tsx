import { isGamePaused, gameNow, gameRaf as requestAnimationFrame, cancelGameRaf as cancelAnimationFrame } from '../../utils/gameClock'
import { useState, useEffect, useRef, useCallback } from 'react'
import { GameLayout } from '../../components/GameLayout'
import { GameResult } from '../../components/GameResult'
import { GAMES } from '../../data/games'
import { saveScore } from '../../utils/storage'

const gameMeta = GAMES.find(g => g.id === 'pong')!

export default function Pong() {
  const [gameState, setGameState] = useState<'idle' | 'playing' | 'gameover'>('idle')
  const [score, setScore] = useState({ p1: 0, ai: 0 })
  const [winner, setWinner] = useState<'p1' | 'ai' | null>(null)

  // Game state for rendering
  const [paddle1X, setPaddle1X] = useState(50) // Player (bottom)
  const [paddle2X, setPaddle2X] = useState(50) // AI (top)
  const [ball, setBall] = useState({ x: 50, y: 50 })

  // Mutable refs for physics loop
  const p1Ref = useRef(50)
  const p2Ref = useRef(50)
  const ballRef = useRef({ x: 50, y: 50, dx: 0, dy: 0 })
  const scoreRef = useRef({ p1: 0, ai: 0 })
  const containerRef = useRef<HTMLDivElement>(null)
  
  const requestRef = useRef<number | null>(null)
  const lastTimeRef = useRef<number | null>(null)
  const gameStateRef = useRef(gameState)
  useEffect(() => {
    gameStateRef.current = gameState
  }, [gameState])

  const paddleW = 20
  const paddleH = 3
  const ballR = 2
  const WIN_SCORE = 5

  const resetBall = useCallback((serveToPlayer: boolean) => {
    const speed = 40
    // Angle slightly off vertical
    const angle = serveToPlayer ? (Math.PI / 2 + (Math.random() - 0.5)) : (-Math.PI / 2 + (Math.random() - 0.5))
    ballRef.current = {
      x: 50,
      y: 50,
      dx: speed * Math.cos(angle),
      dy: speed * Math.sin(angle)
    }
  }, [])

  const startGame = () => {
    setScore({ p1: 0, ai: 0 })
    scoreRef.current = { p1: 0, ai: 0 }
    setWinner(null)
    gameStateRef.current = 'playing'
    setGameState('playing')
    
    p1Ref.current = 50
    p2Ref.current = 50
    setPaddle1X(50)
    setPaddle2X(50)
    resetBall(true)
    setBall({ x: 50, y: 50 })
    
    lastTimeRef.current = gameNow()
  }

  const handleScore = useCallback((scorer: 'p1' | 'ai'): boolean => {
    scoreRef.current[scorer] += 1
    setScore({ ...scoreRef.current })
    
    if (scoreRef.current[scorer] >= WIN_SCORE) {
      setWinner(scorer)
      gameStateRef.current = 'gameover'
      setGameState('gameover')
      // Save 1 if win, 0 if lose
      saveScore(gameMeta, scorer === 'p1' ? 1 : 0)
      return false
    } else {
      resetBall(scorer === 'ai') // serve to loser
      lastTimeRef.current = gameNow()
      return true
    }
  }, [resetBall])

  const update = useCallback(function tick(time: number) {
    if (gameStateRef.current !== 'playing') return
    
    if (lastTimeRef.current !== null) {
      const dt = Math.min((time - lastTimeRef.current) / 1000, 0.032)
      let { x, y, dx, dy } = ballRef.current
      
      x += dx * dt
      y += dy * dt
      
      // Wall collisions (left/right)
      if (x <= ballR) { x = ballR; dx = Math.abs(dx) }
      if (x >= 100 - ballR) { x = 100 - ballR; dx = -Math.abs(dx) }
      
      // Player 1 (Bottom) collision
      const p1X = p1Ref.current
      if (y >= 90 - ballR && y <= 90 + paddleH && dy > 0 && x >= p1X - paddleW/2 && x <= p1X + paddleW/2) {
        y = 90 - ballR
        const hitPos = (x - p1X) / (paddleW / 2) // -1 to 1
        const speed = Math.min(100, Math.sqrt(dx*dx + dy*dy) * 1.1) // speed up
        const angle = hitPos * (Math.PI / 3) // max 60 deg
        dx = speed * Math.sin(angle)
        dy = -speed * Math.cos(angle)
      }
      
      // AI (Top) collision
      const p2X = p2Ref.current
      if (y <= 10 + ballR + paddleH && y >= 10 && dy < 0 && x >= p2X - paddleW/2 && x <= p2X + paddleW/2) {
        y = 10 + ballR + paddleH
        const hitPos = (x - p2X) / (paddleW / 2)
        const speed = Math.min(100, Math.sqrt(dx*dx + dy*dy) * 1.1)
        const angle = hitPos * (Math.PI / 3)
        dx = speed * Math.sin(angle)
        dy = Math.abs(speed * Math.cos(angle)) // force positive (down)
      }
      
      // Scoring
      if (y > 105) {
        if (handleScore('ai')) {
          requestRef.current = requestAnimationFrame(tick)
        }
        return
      } else if (y < -5) {
        if (handleScore('p1')) {
          requestRef.current = requestAnimationFrame(tick)
        }
        return
      }
      
      // AI Logic (moves towards ball X)
      const aiSpeed = 35 * dt
      if (p2X < x - 2) p2Ref.current += aiSpeed
      else if (p2X > x + 2) p2Ref.current -= aiSpeed
      p2Ref.current = Math.max(paddleW/2, Math.min(100 - paddleW/2, p2Ref.current))
      
      ballRef.current = { x, y, dx, dy }
      setBall({ x, y })
      setPaddle2X(p2Ref.current)
    }
    
    lastTimeRef.current = time
    requestRef.current = requestAnimationFrame(tick)
  }, [handleScore])

  // Game-loop driver
  useEffect(() => {
    if (gameState === 'playing') {
      lastTimeRef.current = gameNow()
      requestRef.current = requestAnimationFrame(update)
    }
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current)
    }
  }, [gameState, update])

  // Input Handling
  useEffect(() => {
    const handleMove = (clientX: number) => {
      if (isGamePaused() || !containerRef.current || gameStateRef.current !== 'playing') return
      const rect = containerRef.current.getBoundingClientRect()
      let percent = ((clientX - rect.left) / rect.width) * 100
      percent = Math.max(paddleW/2, Math.min(100 - paddleW/2, percent))
      p1Ref.current = percent
      setPaddle1X(percent)
    }

    const handleMouseMove = (e: MouseEvent) => handleMove(e.clientX)
    const handleTouchMove = (e: TouchEvent) => {
      e.preventDefault()
      handleMove(e.touches[0].clientX)
    }

    if (gameState === 'playing') {
      window.addEventListener('mousemove', handleMouseMove)
      window.addEventListener('touchmove', handleTouchMove, { passive: false })
    }

    return () => {
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('touchmove', handleTouchMove)
    }
  }, [gameState])

  return (
    <GameLayout title={gameMeta.name}>
      <div className="flex flex-col items-center w-full max-w-2xl mx-auto">
        
        <div className="flex justify-between items-center w-full mb-4 px-8 py-3 rounded-2xl border border-cyan-400/20 bg-gradient-to-r from-zinc-500/15 via-cyan-500/10 to-blue-500/15 shadow-inner">
          <div className="flex flex-col items-center">
            <span className="text-xs uppercase font-black text-zinc-400">🤖 AI</span>
            <span className="text-3xl text-zinc-300 font-black tabular-nums">{score.ai}</span>
          </div>
          <span className="text-xs font-black text-white/40 bg-white/5 px-3 py-1 rounded-full border border-white/10">FIRST TO {WIN_SCORE} 🏆</span>
          <div className="flex flex-col items-center">
            <span className="text-xs uppercase font-black text-cyan-300">😎 You</span>
            <span className="text-3xl text-white font-black tabular-nums">{score.p1}</span>
          </div>
        </div>

        <div 
          ref={containerRef}
          className="w-full bg-gradient-to-b from-[#0b1e3a] to-[#0a0f24] border-2 border-cyan-400/25 rounded-3xl relative overflow-hidden shadow-[0_0_50px_rgba(34,211,238,0.2)] aspect-[3/4] touch-none select-none"
        >
          {/* Center Line */}
          <div className="absolute top-1/2 left-0 w-full border-t-2 border-dashed border-white/20" />

          {gameState === 'idle' && (
            <div className="absolute inset-0 bg-black/60 flex flex-col gap-3 items-center justify-center z-20 backdrop-blur-sm p-6 text-center">
              <p className="text-5xl animate-float">🏓</p>
              <button
                onClick={startGame}
                className="bg-gradient-to-r from-cyan-400 to-blue-500 text-gray-950 px-8 py-4 rounded-2xl font-black text-xl shadow-lg shadow-cyan-500/30 transition-transform hover:-translate-y-0.5 active:scale-95"
              >
                🏓 Start Rally
              </button>
              <p className="text-cyan-200/70 text-sm font-bold">Move mouse / finger. First to {WIN_SCORE} wins!</p>
            </div>
          )}

          {/* Ball */}
          <div
            className="absolute rounded-full bg-gradient-to-br from-white to-cyan-200 shadow-[0_0_18px_rgba(255,255,255,1)]"
            style={{
              left: `${ball.x - ballR}%`,
              top: `${ball.y - ballR}%`,
              width: `${ballR * 2}%`,
              height: `${ballR * 2}%`,
            }}
          />

          {/* AI Paddle (Top) */}
          <div
            className="absolute bg-gradient-to-r from-zinc-400 to-zinc-600 rounded-full shadow-lg border border-white/30"
            style={{
              left: `${paddle2X - paddleW/2}%`,
              top: `10%`,
              width: `${paddleW}%`,
              height: `${paddleH}%`,
            }}
          />

          {/* Player Paddle (Bottom) */}
          <div
            className="absolute bg-gradient-to-r from-cyan-400 to-blue-500 rounded-full shadow-[0_0_20px_rgba(34,211,238,0.7)] border border-white/40"
            style={{
              left: `${paddle1X - paddleW/2}%`,
              top: `90%`,
              width: `${paddleW}%`,
              height: `${paddleH}%`,
            }}
          />
        </div>

        {gameState === 'gameover' && (
          <div className="mt-6 w-full animate-pop-in">
            <GameResult
              game={gameMeta}
              isWin={winner === 'p1'}
              message={winner === 'p1' ? '🏆 You beat the AI!' : '🤖 The AI beat you!'}
              onRestart={startGame}
            />
          </div>
        )}
      </div>
    </GameLayout>
  )
}
