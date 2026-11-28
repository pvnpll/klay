import React, { lazy, Suspense } from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import App from './App.tsx'
import Home from './pages/Home.tsx'
import MovedGame from './pages/MovedGame.tsx'
const FallingTiles = lazy(() => import('./pages/games/FallingTiles.tsx'))
const NumberRush = lazy(() => import('./pages/games/NumberRush.tsx'))
const Memory = lazy(() => import('./pages/games/Memory.tsx'))
const Typing = lazy(() => import('./pages/games/Typing.tsx'))
const Snake = lazy(() => import('./pages/games/Snake.tsx'))
const WordGuess = lazy(() => import('./pages/games/WordGuess.tsx'))
const Game2048 = lazy(() => import('./pages/games/Game2048.tsx'))
const TargetClick = lazy(() => import('./pages/games/TargetClick.tsx'))
const Sudoku = lazy(() => import('./pages/games/Sudoku.tsx'))
const PerfectTiming = lazy(() => import('./pages/games/PerfectTiming.tsx'))
const OneSecond = lazy(() => import('./pages/games/OneSecond.tsx'))
const MentalMath = lazy(() => import('./pages/games/MentalMath.tsx'))
const DontTouchRed = lazy(() => import('./pages/games/DontTouchRed.tsx'))
const GridMemory = lazy(() => import('./pages/games/GridMemory.tsx'))
const RiskIt = lazy(() => import('./pages/games/RiskIt.tsx'))
const OddOneOut = lazy(() => import('./pages/games/OddOneOut.tsx'))
const Sequence = lazy(() => import('./pages/games/Sequence.tsx'))
const StroopTest = lazy(() => import('./pages/games/StroopTest.tsx'))
const Breakout = lazy(() => import('./pages/games/Breakout.tsx'))
const Pong = lazy(() => import('./pages/games/Pong.tsx'))
const Stack = lazy(() => import('./pages/games/Stack.tsx'))
const Bounce = lazy(() => import('./pages/games/Bounce.tsx'))
const SpaceImpact = lazy(() => import('./pages/games/SpaceImpact.tsx'))
const PrinceOfPersia = lazy(() => import('./pages/games/PrinceOfPersia.tsx'))
const RapidRoll = lazy(() => import('./pages/games/RapidRoll.tsx'))
const Asphalt = lazy(() => import('./pages/games/Asphalt.tsx'))
const Hanuman = lazy(() => import('./pages/games/Hanuman.tsx'))
const DiamondRush = lazy(() => import('./pages/games/DiamondRush.tsx'))
const KnifeSpin = lazy(() => import('./pages/games/KnifeSpin.tsx'))
const NinjaFruitSlice = lazy(() => import('./pages/games/NinjaFruitSlice.tsx'))
const WatermelonFruit = lazy(() => import('./pages/games/WatermelonFruit.tsx'))
const BallBlast = lazy(() => import('./pages/games/BallBlast.tsx'))
const BlockSnap = lazy(() => import('./pages/games/BlockSnap.tsx'))
const ColorSort = lazy(() => import('./pages/games/ColorSort.tsx'))
const GlazeGlide = lazy(() => import('./pages/games/GlazeGlide.tsx'))
const LilyPadFrenzy = lazy(() => import('./pages/games/LilyPadFrenzy.tsx'))
import './index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <Suspense fallback={<div className="p-12 text-center text-white" role="status">Loading game…</div>}>
      <Routes>
        <Route path="/" element={<App />}>
          <Route index element={<Home />} />
          <Route path="connect-four" element={<MovedGame />} />
          <Route path="dots-and-boxes" element={<MovedGame />} />
          <Route path="reaction-duel" element={<MovedGame />} />
          <Route path="tic-tac-toe" element={<MovedGame />} />
          <Route path="chess" element={<MovedGame />} />
          <Route path="falling-tiles" element={<FallingTiles />} />
          <Route path="number-rush" element={<NumberRush />} />
          <Route path="memory" element={<Memory />} />
          <Route path="typing" element={<Typing />} />
          <Route path="snake" element={<Snake />} />
          <Route path="word-guess" element={<WordGuess />} />
          <Route path="2048" element={<Game2048 />} />
          <Route path="target-click" element={<TargetClick />} />
          <Route path="sudoku" element={<Sudoku />} />
          <Route path="perfect-timing" element={<PerfectTiming />} />
          <Route path="one-second" element={<OneSecond />} />
          <Route path="mental-math" element={<MentalMath />} />
        <Route path="dont-touch-red" element={<DontTouchRed />} />
          <Route path="grid-memory" element={<GridMemory />} />
          <Route path="risk-it" element={<RiskIt />} />
        <Route path="odd-one-out" element={<OddOneOut />} />
          <Route path="sequence" element={<Sequence />} />
          <Route path="stroop-test" element={<StroopTest />} />
        <Route path="breakout" element={<Breakout />} />
          <Route path="pong" element={<Pong />} />
          <Route path="stack" element={<Stack />} />
          <Route path="bounce" element={<Bounce />} />
          <Route path="space-impact" element={<SpaceImpact />} />
          <Route path="prince-of-persia" element={<PrinceOfPersia />} />
          <Route path="rapid-roll" element={<RapidRoll />} />
          <Route path="asphalt" element={<Asphalt />} />
          <Route path="hanuman" element={<Hanuman />} />
          <Route path="diamond-rush" element={<DiamondRush />} />
          <Route path="knife-spin" element={<KnifeSpin />} />
          <Route path="ninja-fruit-slice" element={<NinjaFruitSlice />} />
          <Route path="watermelon-fruit" element={<WatermelonFruit />} />
          <Route path="ball-blast" element={<BallBlast />} />
          <Route path="block-snap" element={<BlockSnap />} />
          <Route path="color-sort" element={<ColorSort />} />
          <Route path="glaze-glide" element={<GlazeGlide />} />
          <Route path="lilypad-frenzy" element={<LilyPadFrenzy />} />
        </Route>
      </Routes>
      </Suspense>
    </BrowserRouter>
  </React.StrictMode>,
)
