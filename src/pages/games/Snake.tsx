import { gameNow, gameRaf as requestAnimationFrame, cancelGameRaf as cancelAnimationFrame, isGamePaused } from '../../utils/gameClock'
import { useState, useEffect, useCallback, useRef } from 'react'
import { GameLayout } from '../../components/GameLayout'
import { SwipeSurface, TouchPreferencesModal } from '../../components/touch'
import { GameResult } from '../../components/GameResult'
import { GAMES } from '../../data/games'
import { saveScore, getStats } from '../../utils/storage'
import { RotateCcw, Pause, Play, Sliders } from 'lucide-react'

const gameMeta = GAMES.find(g => g.id === 'snake')!

const GRID_SIZE = 20
const INITIAL_SNAKE = [{ x: 10, y: 10 }]
const INITIAL_DIRECTION = { x: 0, y: -1 }

type Point = { x: number; y: number }
type GameState = 'idle' | 'playing' | 'gameover'

export default function Snake() {
  const [snake, setSnake] = useState<Point[]>(INITIAL_SNAKE)
  const [direction, setDirection] = useState<Point>(INITIAL_DIRECTION)
  const [food, setFood] = useState<Point>({ x: 5, y: 5 })
  const [score, setScore] = useState(0)
  
  const [bestScore, setBestScore] = useState<number | undefined>(() => {
    return getStats().bests[gameMeta.id]
  })
  const [isNewBest, setIsNewBest] = useState(false)
  const [gameState, setGameState] = useState<GameState>('idle')

  const [edgeFlash, setEdgeFlash] = useState<'up' | 'down' | 'left' | 'right' | null>(null)
  const [showPreferences, setShowPreferences] = useState(false)
  const edgeFlashTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const snakeRef = useRef(snake)
  const turnedRef = useRef(false)
  const directionRef = useRef(direction)
  const queuedDirectionRef = useRef<Point | null>(null)
  const lastUpdateRef = useRef(0)
  const requestRef = useRef<number>(0)

  const scoreRef = useRef(0)
  const gameStateRef = useRef<GameState>('idle')
  useEffect(() => {
    gameStateRef.current = gameState
  }, [gameState])

  const generateFood = useCallback((currentSnake: Point[]) => {
    let newFood: Point
    while (true) {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE)
      }
      if (!currentSnake.some(segment => segment.x === newFood.x && segment.y === newFood.y)) {
        break
      }
    }
    return newFood
  }, [])

  const resetGame = useCallback(() => {
    const start = [{ x: 10, y: 10 }]
    snakeRef.current = start
    turnedRef.current = false
    queuedDirectionRef.current = null
    setSnake(start)
    setDirection(INITIAL_DIRECTION)
    directionRef.current = INITIAL_DIRECTION
    setScore(0)
    scoreRef.current = 0
    setFood(generateFood(start))
    gameStateRef.current = 'playing'
    setGameState('playing')
    setIsNewBest(false)
    lastUpdateRef.current = gameNow()
  }, [generateFood])

  const gameOver = useCallback(() => {
    if (gameStateRef.current !== 'playing') return
    gameStateRef.current = 'gameover'
    setGameState('gameover')
    const { isNewBest, bestScore: newBest } = saveScore(gameMeta, scoreRef.current)
    setIsNewBest(isNewBest)
    setBestScore(newBest)
  }, [])

  const update = useCallback(function tick(time: number) {
    if (gameStateRef.current !== 'playing') return

    if (time - lastUpdateRef.current > 120) {
      if (queuedDirectionRef.current) {
        const queued = queuedDirectionRef.current
        const curr = directionRef.current
        if (!(queued.x === -curr.x && queued.y === -curr.y)) {
          directionRef.current = queued
        }
        queuedDirectionRef.current = null
      }
      turnedRef.current = false
      const prevSnake = snakeRef.current
        const head = prevSnake[0]
        const newHead = {
          x: head.x + directionRef.current.x,
          y: head.y + directionRef.current.y
        }

        // Check wall collision
        if (
          newHead.x < 0 ||
          newHead.x >= GRID_SIZE ||
          newHead.y < 0 ||
          newHead.y >= GRID_SIZE
        ) {
          gameOver()
          return
        }

        // Check self collision
        const eating = newHead.x === food.x && newHead.y === food.y
        if ((eating ? prevSnake : prevSnake.slice(0, -1)).some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
          gameOver()
          return
        }

        const newSnake = [newHead, ...prevSnake]

        // Check food collision
        if (newHead.x === food.x && newHead.y === food.y) {
          scoreRef.current += 10
          setScore(scoreRef.current)
          if (newSnake.length === GRID_SIZE * GRID_SIZE) {
            snakeRef.current = newSnake
            setSnake(newSnake)
            gameOver()
            return
          }
          setFood(generateFood(newSnake))
        } else {
          newSnake.pop()
        }

        snakeRef.current = newSnake
        setSnake(newSnake)
        lastUpdateRef.current = time
      }

      requestRef.current = requestAnimationFrame(tick)
    },
    [food, generateFood, gameOver]
  )

  useEffect(() => {
    if (gameState === 'playing') {
      requestRef.current = requestAnimationFrame(update)
    }
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current)
    }
  }, [gameState, update])

  const triggerEdgeFlash = useCallback((dir: 'up' | 'down' | 'left' | 'right') => {
    setEdgeFlash(dir)
    if (edgeFlashTimeoutRef.current) clearTimeout(edgeFlashTimeoutRef.current)
    edgeFlashTimeoutRef.current = setTimeout(() => {
      setEdgeFlash(null)
    }, 180)
  }, [])

  const handleTurnRequest = useCallback((dir: 'up' | 'down' | 'left' | 'right') => {
    if (gameStateRef.current !== 'playing') {
      if (gameStateRef.current === 'idle' || gameStateRef.current === 'gameover') {
        resetGame()
      }
      return
    }

    let targetPoint: Point
    switch (dir) {
      case 'up':
        targetPoint = { x: 0, y: -1 }
        break
      case 'down':
        targetPoint = { x: 0, y: 1 }
        break
      case 'left':
        targetPoint = { x: -1, y: 0 }
        break
      case 'right':
        targetPoint = { x: 1, y: 0 }
        break
    }

    const currentDir = directionRef.current
    const isOpposite = targetPoint.x === -currentDir.x && targetPoint.y === -currentDir.y
    const isSame = targetPoint.x === currentDir.x && targetPoint.y === currentDir.y

    if (isOpposite || isSame) return

    if (!turnedRef.current) {
      directionRef.current = targetPoint
      turnedRef.current = true
      triggerEdgeFlash(dir)
    } else {
      // Queue next turn if not reverse of the newly active direction
      const activeDir = directionRef.current
      if (!(targetPoint.x === -activeDir.x && targetPoint.y === -activeDir.y)) {
        queuedDirectionRef.current = targetPoint
        triggerEdgeFlash(dir)
      }
    }
  }, [triggerEdgeFlash, resetGame])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isGamePaused()) return
      // Prevent default scrolling for arrow keys and space
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault()
      }

      if (gameState !== 'playing') {
        if (e.key === ' ' || e.key === 'Enter') {
          resetGame()
        }
        return
      }

      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          handleTurnRequest('up')
          break
        case 'ArrowDown':
        case 's':
        case 'S':
          handleTurnRequest('down')
          break
        case 'ArrowLeft':
        case 'a':
        case 'A':
          handleTurnRequest('left')
          break
        case 'ArrowRight':
        case 'd':
        case 'D':
          handleTurnRequest('right')
          break
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [gameState, handleTurnRequest, resetGame])

  return (
    <GameLayout title={gameMeta.name}>
      <div className="flex flex-col items-center relative select-none">
        <div className="flex justify-between w-full max-w-md mb-3 px-5 text-sm font-black bg-gradient-to-r from-lime-500/20 to-emerald-500/10 py-2.5 rounded-2xl border border-lime-400/20 shadow-inner">
          <span className="text-lime-200">🍏 SCORE <span className="text-white text-xl ml-1 tabular-nums">{score}</span></span>
          <span className="text-gray-300">👑 BEST <span className="text-white text-xl ml-1 tabular-nums">{bestScore || 0}</span></span>
        </div>

        {/* Snake Grid Board (Interactive SwipeSurface for Direct Mobile Swiping) */}
        <SwipeSurface
          onSwipe={handleTurnRequest}
          onTap={() => {
            if (gameState === 'idle' || gameState === 'gameover') {
              resetGame()
            }
          }}
          edgeFlash={edgeFlash}
          className="relative bg-[#0a1f14] border-2 border-lime-400/30 rounded-3xl overflow-hidden shadow-[0_0_40px_rgba(74,222,128,0.25)] cursor-pointer"
          style={{ width: '100%', maxWidth: 360, aspectRatio: '1' }}
        >
          <div className="absolute inset-0 opacity-20 pointer-events-none" style={{ backgroundImage: 'linear-gradient(rgba(74,222,128,0.4) 1px, transparent 1px), linear-gradient(90deg, rgba(74,222,128,0.4) 1px, transparent 1px)', backgroundSize: '5% 5%' }} />
          {gameState === 'idle' && (
            <div className="absolute inset-0 bg-black/60 flex flex-col gap-3 items-center justify-center z-10 backdrop-blur-sm p-6 text-center">
              <p className="text-5xl animate-float">🐍</p>
              <button
                type="button"
                onClick={resetGame}
                className="bg-gradient-to-r from-lime-400 to-emerald-500 text-gray-950 px-8 py-4 rounded-2xl font-black text-xl shadow-lg shadow-emerald-500/30 transition-transform hover:-translate-y-0.5 active:scale-95 cursor-pointer"
              >
                ▶ Play Snake
              </button>
              <p className="text-lime-200/70 text-sm font-bold">Eat apples, swipe anywhere to steer!</p>
            </div>
          )}

          {snake.map((segment, i) => (
            <div
              key={i}
              className="absolute transition-all duration-[100ms] ease-linear"
              style={{
                width: `${100 / GRID_SIZE}%`,
                height: `${100 / GRID_SIZE}%`,
                left: `${(segment.x / GRID_SIZE) * 100}%`,
                top: `${(segment.y / GRID_SIZE) * 100}%`
              }}
            >
              <div className={`w-full h-full flex items-center justify-center ${i === 0 ? 'bg-lime-300 rounded-lg shadow-[0_0_12px_rgba(163,230,53,0.9)] text-[10px] z-10' : 'bg-emerald-600 rounded-[4px]'}`}>
                {i === 0 ? '👀' : ''}
              </div>
            </div>
          ))}

          <div
            className="absolute transition-all duration-300 flex items-center justify-center animate-float"
            style={{
              width: `${100 / GRID_SIZE}%`,
              height: `${100 / GRID_SIZE}%`,
              left: `${(food.x / GRID_SIZE) * 100}%`,
              top: `${(food.y / GRID_SIZE) * 100}%`
            }}
          >
            <span className="text-sm leading-none">🍎</span>
          </div>
        </SwipeSurface>

        {/* Minimal Auxiliary Controls Bar (Swipe Hint, Pause, Retry, Preferences) */}
        <div
          style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}
          className="w-full max-w-md mt-3 flex items-center justify-between px-2 text-xs font-mono"
        >
          <div className="text-slate-400 text-[11px] flex items-center gap-1.5">
            <span>👆 Swipe board to steer</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={resetGame}
              aria-label="Retry"
              className="px-3 py-1.5 rounded-xl bg-slate-800 text-slate-200 border border-slate-700 hover:text-white flex items-center gap-1.5 transition-colors cursor-pointer text-xs"
              title="Restart Game"
            >
              <RotateCcw size={14} /> Retry
            </button>

            <button
              type="button"
              onClick={() => {
                if (gameState === 'playing') setGameState('idle')
                else resetGame()
              }}
              aria-label={gameState === 'playing' ? 'Pause' : 'Start'}
              className="px-3 py-1.5 rounded-xl bg-slate-800 text-slate-200 border border-slate-700 hover:text-white flex items-center gap-1.5 transition-colors cursor-pointer text-xs"
              title={gameState === 'playing' ? 'Pause' : 'Start'}
            >
              {gameState === 'playing' ? <Pause size={14} /> : <Play size={14} />}
              {gameState === 'playing' ? 'Pause' : 'Play'}
            </button>

            <button
              type="button"
              onClick={() => setShowPreferences(true)}
              aria-label="Controls settings"
              className="p-1.5 rounded-xl bg-slate-800 text-slate-300 border border-slate-700 hover:text-white transition-colors cursor-pointer"
              title="Controls settings"
            >
              <Sliders size={14} />
            </button>
          </div>
        </div>

        {gameState === 'gameover' && (
          <div className="mt-6 w-full max-w-md animate-pop-in">
            <GameResult
              game={gameMeta}
              score={score}
              isNewBest={isNewBest}
              bestScore={bestScore}
              onRestart={resetGame}
              isWin={false}
            />
          </div>
        )}

        {/* Mobile Control Preferences Modal */}
        <TouchPreferencesModal
          isOpen={showPreferences}
          onClose={() => setShowPreferences(false)}
        />
      </div>
    </GameLayout>
  )
}
