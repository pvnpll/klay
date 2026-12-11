import { gameInterval as setInterval, clearGameTimer as clearInterval, gameTimeout as setTimeout, isGamePaused } from '../../utils/gameClock'
import { useState, useEffect, useRef, useCallback } from 'react'
import { GameLayout } from '../../components/GameLayout'
import { GameResult } from '../../components/GameResult'
import { GAMES } from '../../data/games'
import { saveScore, getStats } from '../../utils/storage'

const gameMeta = GAMES.find(g => g.id === 'mental-math')!

const createEquation = (currentScore: number) => {
  // Difficulty scales slightly with score
  const maxNum = Math.min(10 + Math.floor(currentScore / 5) * 5, 50)
  
  const ops = ['+', '-', '*']
  const op = ops[Math.floor(Math.random() * ops.length)]
  
  let n1, n2, a
  
  if (op === '+') {
    n1 = Math.floor(Math.random() * maxNum) + 1
    n2 = Math.floor(Math.random() * maxNum) + 1
    a = n1 + n2
  } else if (op === '-') {
    n1 = Math.floor(Math.random() * maxNum) + 10
    n2 = Math.floor(Math.random() * n1)
    a = n1 - n2
  } else {
    // Keep multiplication simpler
    const multMax = Math.min(12, 5 + Math.floor(currentScore / 10))
    n1 = Math.floor(Math.random() * multMax) + 2
    n2 = Math.floor(Math.random() * multMax) + 2
    a = n1 * n2
  }
  
  return { q: `${n1} ${op} ${n2} = `, a }
}

export default function MentalMath() {
  const [gameState, setGameState] = useState<'idle' | 'playing' | 'gameover'>('idle')
  const [score, setScore] = useState(0)
  const [timeLeft, setTimeLeft] = useState(30)
  
  const [equation, setEquation] = useState({ q: '', a: 0 })
  const [input, setInput] = useState('')
  const [flash, setFlash] = useState<'correct' | 'wrong' | null>(null)

  const [bestScore, setBestScore] = useState<number | undefined>(() => {
    return getStats().bests[gameMeta.id]
  })
  const [isNewBest, setIsNewBest] = useState(false)

  const timerRef = useRef<number | null>(null)
  const scoreRef = useRef(0)
  const timeLeftRef = useRef(30)

  const handleGameOver = useCallback((finalScore: number) => {
    if (timerRef.current) clearInterval(timerRef.current)
    setGameState('gameover')
    const { isNewBest, bestScore: newBest } = saveScore(gameMeta, finalScore)
    setIsNewBest(isNewBest)
    setBestScore(newBest)
  }, [])

  const generateEquation = (currentScore: number) => {
    setEquation(createEquation(currentScore))
    setInput('')
  }

  const startGame = () => {
    setGameState('playing')
    scoreRef.current = 0
    setScore(0)
    timeLeftRef.current = 30
    setTimeLeft(30)
    setIsNewBest(false)
    setInput('')
    generateEquation(0)
  }

  useEffect(() => {
    if (gameState === 'playing') {
      timerRef.current = setInterval(() => {
        const nextTime = Math.max(0, timeLeftRef.current - 1)
        timeLeftRef.current = nextTime
        setTimeLeft(nextTime)
        if (nextTime <= 0) {
          handleGameOver(scoreRef.current)
        }
      }, 1000)
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [gameState, handleGameOver])

  const triggerFlash = (type: 'correct' | 'wrong') => {
    setFlash(type)
    setTimeout(() => setFlash(null), 200)
  }

  const submitAnswer = () => {
    if (timeLeft <= 0 || gameState !== 'playing' || input === '') return
    
    const parsed = parseInt(input)
    if (parsed === equation.a) {
      const nextScore = scoreRef.current + 1
      scoreRef.current = nextScore
      setScore(nextScore)
      const nextTime = Math.min(60, timeLeftRef.current + 2)
      timeLeftRef.current = nextTime
      setTimeLeft(nextTime) // +2 seconds for correct
      triggerFlash('correct')
      generateEquation(nextScore)
    } else {
      const nextTime = Math.max(0, timeLeftRef.current - 3)
      timeLeftRef.current = nextTime
      setTimeLeft(nextTime) // -3 seconds for wrong
      triggerFlash('wrong')
      setInput('')
      if (nextTime <= 0) {
        handleGameOver(scoreRef.current)
      }
    }
  }

  const handleKeyClick = (key: string) => {
    if (timeLeft <= 0 || gameState !== 'playing') return
    if (key === 'ENTER') {
      submitAnswer()
    } else if (key === 'BACKSPACE') {
      setInput(prev => prev.slice(0, -1))
    } else if (input.length < 4) {
      setInput(prev => prev + key)
    }
  }

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isGamePaused()) return
      if (timeLeft <= 0 || gameState !== 'playing') return
      if (e.key >= '0' && e.key <= '9') handleKeyClick(e.key)
      if (e.key === 'Backspace') handleKeyClick('BACKSPACE')
      if (e.key === 'Enter') handleKeyClick('ENTER')
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  })

  return (
    <GameLayout title={gameMeta.name}>
      <div className="flex flex-col items-center w-full max-w-md mx-auto relative">
        
        <div className="flex justify-between w-full mb-4 px-5 text-sm font-black bg-gradient-to-r from-amber-500/20 to-orange-500/10 py-3 rounded-2xl border border-amber-400/20 shadow-inner">
          <span className="text-amber-200">⭐ SCORE <span className="text-white text-2xl ml-1 tabular-nums">{score}</span></span>
          <span className={`${timeLeft <= 5 ? 'text-red-400 animate-pulse' : 'text-gray-300'}`}>⏳ TIME <span className="text-white text-2xl ml-1 tabular-nums">{timeLeft}s</span></span>
        </div>

        <div className={`w-full bg-gradient-to-b from-amber-500/15 to-orange-600/5 border-2 rounded-3xl p-6 sm:p-8 flex flex-col items-center shadow-[0_0_50px_rgba(251,146,60,0.2)] transition-colors duration-150
          ${flash === 'correct' ? 'border-emerald-400 bg-emerald-950/40' : ''}
          ${flash === 'wrong' ? 'border-red-500 bg-red-950/40' : ''}
          ${flash === null ? 'border-amber-400/20' : ''}
        `}>
          
          {gameState === 'idle' && (
            <button
              onClick={startGame}
              className="bg-gradient-to-r from-amber-400 to-orange-500 hover:brightness-110 text-gray-950 px-8 py-4 rounded-2xl font-black text-xl shadow-lg shadow-amber-500/30 transition-transform hover:-translate-y-0.5 active:scale-95 w-full"
            >
              ⏱️ Start Timer
            </button>
          )}

          {gameState !== 'idle' && (
            <>
              <div className="text-4xl sm:text-5xl font-black mb-6 text-white text-center w-full min-h-[60px] flex items-center justify-center">
                {gameState === 'playing' ? (
                  <span>
                    {equation.q}
                    <span className="text-amber-400 border-b-4 border-amber-400/50 pb-1 ml-2 min-w-[60px] inline-block text-center">
                      {input}
                    </span>
                  </span>
                ) : (
                  <span className="text-amber-300/70">⌛ Time's Up!</span>
                )}
              </div>

              {/* Virtual Numpad */}
              <div className="grid grid-cols-3 gap-2 sm:gap-3 w-full max-w-[280px]">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(num => (
                  <button
                    key={num}
                    onClick={() => handleKeyClick(num.toString())}
                    disabled={gameState !== 'playing'}
                    className="bg-gradient-to-b from-slate-600 to-slate-800 hover:brightness-125 text-white h-14 sm:h-16 rounded-2xl font-black text-2xl active:scale-95 transition-transform disabled:opacity-50 touch-manipulation border border-white/20 shadow-lg"
                  >
                    {num}
                  </button>
                ))}
                <button
                  onClick={() => handleKeyClick('BACKSPACE')}
                  disabled={gameState !== 'playing'}
                  className="bg-rose-500/30 hover:bg-rose-500/50 text-rose-200 h-14 sm:h-16 rounded-2xl font-black text-xl active:scale-95 transition-transform disabled:opacity-50 touch-manipulation border border-rose-400/30"
                >
                  ⌫
                </button>
                <button
                  onClick={() => handleKeyClick('0')}
                  disabled={gameState !== 'playing'}
                  className="bg-gradient-to-b from-slate-600 to-slate-800 hover:brightness-125 text-white h-14 sm:h-16 rounded-2xl font-black text-2xl active:scale-95 transition-transform disabled:opacity-50 touch-manipulation border border-white/20 shadow-lg"
                >
                  0
                </button>
                <button
                  onClick={() => handleKeyClick('ENTER')}
                  disabled={gameState !== 'playing'}
                  className="bg-gradient-to-b from-amber-400 to-orange-500 hover:brightness-110 text-gray-950 h-14 sm:h-16 rounded-2xl font-black text-xl active:scale-95 transition-transform disabled:opacity-50 touch-manipulation shadow-lg"
                >
                  Enter
                </button>
              </div>
            </>
          )}

        </div>

        {gameState === 'gameover' && (
          <div className="mt-6 w-full animate-pop-in">
            <GameResult
              game={gameMeta}
              score={score}
              isNewBest={isNewBest}
              bestScore={bestScore}
              onRestart={startGame}
              message={`🧠 ${score} correct answers!`}
            />
          </div>
        )}
      </div>
    </GameLayout>
  )
}
