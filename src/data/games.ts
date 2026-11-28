import { Zap, Hash, Brain, Grid3X3, Keyboard, PlaySquare, Type, CircleDot, Rocket, Swords, Disc, Car, Gem, Flame, Droplets, Paintbrush } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export type ScoreType = 'time' | 'score' | 'accuracy' | 'lower-is-better' | 'win-loss'

export interface GameMetadata {
  id: string
  name: string
  description: string
  rules: string[]
  category: 'Quick' | 'Speed' | 'Puzzle' | 'Classic' | 'Skill' | 'Strategy' | 'Brain' | 'Word' | 'Chaos' | 'Arcade'
  difficulty: 'Easy' | 'Medium' | 'Hard'
  estimatedDuration: string
  scoreType: ScoreType
  path: string
  Icon: LucideIcon
  colorClass: string
  gradientClass: string
}

export const GAMES: GameMetadata[] = [
  {
    id: "hanuman",
    name: "Hanuman: Son of the Wind",
    description: "A little hero with a mighty gada! Collect mangoes, smash pots, unleash Gada Storm, and face the temple’s final guardian.",
    rules: ["Move with WASD or arrows; hold Shift to sprint. Drag or use Q/E to rotate the camera.", "Press J for a gada combo. Hold C to guard. Collect mangoes and smash pots to heal and charge Gada Storm; press L when ready.", "Space jumps. K unleashes a divine leap with a damaging landing and an eight-second cooldown.", "Defeat five guardians and press F near each of three seals. The last seal awakens the Storm Guardian: jump over its pink waves and defeat it. Escape pauses."],
    category: "Arcade",
    difficulty: "Medium",
    estimatedDuration: "5 minutes",
    scoreType: "win-loss",
    path: "/hanuman",
    Icon: Swords,
    colorClass: "text-amber-300 bg-amber-300/10",
    gradientClass: "from-amber-500/20 to-orange-700/20"
  },
  {
    id: "breakout",
    name: "Breakout",
    description: "Destroy all the bricks with the bouncing ball.",
    rules: [
      "Move your mouse or drag your finger across the board to control the bottom paddle.",
      "Break all the bricks to complete the level.",
      "Don't let the ball fall past your paddle!",
      "The ball gets faster over time."
    ],
    category: "Arcade",
    difficulty: "Medium",
    estimatedDuration: "2 minutes",
    scoreType: "score",
    path: "/breakout",
    Icon: Zap,
    colorClass: "text-red-400 bg-red-400/10",
    gradientClass: "from-red-400/20 to-orange-500/20"
  },
  {
    id: "pong",
    name: "Pong",
    description: "Classic paddle and ball action against an AI.",
    rules: [
      "Move your mouse or drag your finger across the board to control the bottom paddle.",
      "Hit the ball past the AI's top paddle to score.",
      "First to 5 points wins!",
      "The angle changes based on where the ball hits the paddle."
    ],
    category: "Arcade",
    difficulty: "Medium",
    estimatedDuration: "2 minutes",
    scoreType: "score",
    path: "/pong",
    Icon: Zap,
    colorClass: "text-zinc-400 bg-zinc-400/10",
    gradientClass: "from-zinc-400/20 to-gray-600/20"
  },
  {
    id: "stack",
    name: "Stack",
    description: "Stack the blocks as high as you can without them falling.",
    rules: [
      "A block will move back and forth.",
      "Tap to drop it on the stack.",
      "Any part of the block hanging over the edge is sliced off.",
      "Overhang is trimmed away. Blocks speed up after each successful drop."
    ],
    category: "Arcade",
    difficulty: "Hard",
    estimatedDuration: "1 minute",
    scoreType: "score",
    path: "/stack",
    Icon: Hash,
    colorClass: "text-indigo-400 bg-indigo-400/10",
    gradientClass: "from-indigo-400/20 to-violet-600/20"
  },
  {
    id: "odd-one-out",
    name: "Odd One Out",
    description: "Find the one emoji that doesn't belong before time runs out.",
    rules: [
      "A grid of identical items will appear.",
      "One item is slightly different.",
      "Find and click it as fast as possible.",
      "The grid grows larger each round!"
    ],
    category: "Brain",
    difficulty: "Medium",
    estimatedDuration: "1 minute",
    scoreType: "score",
    path: "/odd-one-out",
    Icon: Brain,
    colorClass: "text-fuchsia-400 bg-fuchsia-400/10",
    gradientClass: "from-fuchsia-400/20 to-purple-600/20"
  },
  {
    id: "sequence",
    name: "Sequence",
    description: "Determine the next number in the mathematical pattern.",
    rules: [
      "A sequence of numbers is displayed.",
      "Figure out the pattern (addition, multiplication, etc.).",
      "Select the correct next number from the choices.",
      "Solve as many as you can!"
    ],
    category: "Brain",
    difficulty: "Medium",
    estimatedDuration: "2 minutes",
    scoreType: "score",
    path: "/sequence",
    Icon: Hash,
    colorClass: "text-blue-400 bg-blue-400/10",
    gradientClass: "from-blue-400/20 to-cyan-600/20"
  },
  {
    id: "stroop-test",
    name: "Stroop Test",
    description: "Click the COLOR of the text, not the word itself!",
    rules: [
      "A word will appear on screen.",
      "The word will spell a color (e.g., 'RED').",
      "The ink may be a different color from the word.",
      "You must click the button that matches the INK color."
    ],
    category: "Brain",
    difficulty: "Hard",
    estimatedDuration: "1 minute",
    scoreType: "score",
    path: "/stroop-test",
    Icon: Zap,
    colorClass: "text-rose-400 bg-rose-400/10",
    gradientClass: "from-rose-400/20 to-orange-600/20"
  },
  {
    id: "dont-touch-red",
    name: "Don't Touch Red",
    description: "Click the safe targets before they disappear. Never touch red!",
    rules: [
      "Shapes will appear on the screen.",
      "Click them to score points before they vanish.",
      "If you click a RED shape, you instantly lose.",
      "If a safe shape disappears before you click it, you lose."
    ],
    category: "Chaos",
    difficulty: "Hard",
    estimatedDuration: "1 minute",
    scoreType: "score",
    path: "/dont-touch-red",
    Icon: Zap,
    colorClass: "text-red-500 bg-red-500/10",
    gradientClass: "from-red-500/20 to-orange-600/20"
  },
  {
    id: "risk-it",
    name: "Risk It",
    description: "Push your luck. Bank your points or risk it for a higher multiplier!",
    rules: [
      "The multiplier will continuously increase.",
      "Click BANK to secure your current score.",
      "If the system CRASHES before you bank, you lose the round.",
      "Play 5 rounds. Banked points stay safe; a crash earns zero for that round."
    ],
    category: "Strategy",
    difficulty: "Medium",
    estimatedDuration: "2 minutes",
    scoreType: "score",
    path: "/risk-it",
    Icon: Brain,
    colorClass: "text-emerald-400 bg-emerald-400/10",
    gradientClass: "from-emerald-400/20 to-green-600/20"
  },
  {
    id: "grid-memory",
    name: "Grid Memory",
    description: "Remember the highlighted tiles and repeat the pattern.",
    rules: [
      "A sequence of tiles will flash on the grid.",
      "Memorize their locations.",
      "Click the tiles that flashed in any order.",
      "The grid grows larger as you progress!"
    ],
    category: "Brain",
    difficulty: "Hard",
    estimatedDuration: "2 minutes",
    scoreType: "score",
    path: "/grid-memory",
    Icon: Grid3X3,
    colorClass: "text-purple-400 bg-purple-400/10",
    gradientClass: "from-purple-400/20 to-indigo-500/20"
  },
  {
    id: "perfect-timing",
    name: "Perfect Timing",
    description: "Stop the moving indicator exactly inside the target zone.",
    rules: [
      "A marker will move back and forth.",
      "Click or tap when the marker is inside the green zone.",
      "Each success shrinks the zone and increases speed.",
      "Miss the zone once, and it's game over!"
    ],
    category: "Skill",
    difficulty: "Medium",
    estimatedDuration: "1 minute",
    scoreType: "score",
    path: "/perfect-timing",
    Icon: Zap,
    colorClass: "text-rose-400 bg-rose-400/10",
    gradientClass: "from-rose-400/20 to-pink-500/20"
  },
  {
    id: "one-second",
    name: "One Second",
    description: "Try to stop the timer at exactly 1.000 seconds.",
    rules: [
      "Hold the button to start the timer.",
      "The timer will hide after a moment.",
      "Release exactly when you think 1 second has passed.",
      "Get as close to 1.000s as possible!"
    ],
    category: "Quick",
    difficulty: "Hard",
    estimatedDuration: "30 seconds",
    scoreType: "accuracy",
    path: "/one-second",
    Icon: Brain,
    colorClass: "text-cyan-400 bg-cyan-400/10",
    gradientClass: "from-cyan-400/20 to-blue-500/20"
  },
  {
    id: "mental-math",
    name: "Mental Math",
    description: "Solve as many math problems as you can before time runs out.",
    rules: [
      "You start with 30 seconds.",
      "Solve the equation using the numpad.",
      "Correct answers give you points and extra time.",
      "Wrong answers deduct time."
    ],
    category: "Brain",
    difficulty: "Medium",
    estimatedDuration: "2 minutes",
    scoreType: "score",
    path: "/mental-math",
    Icon: Hash,
    colorClass: "text-amber-400 bg-amber-400/10",
    gradientClass: "from-amber-400/20 to-orange-500/20"
  },
  {
    id: "sudoku",
    name: "Sudoku",
    description: "Hard difficulty Sudoku generator. A new puzzle every time.",
    rules: [
      "Fill the 9x9 grid with numbers 1-9.",
      "Each row, column, and 3x3 block must contain all digits 1-9 without repetition.",
      "Complete the puzzle as fast as possible."
    ],
    category: "Puzzle",
    difficulty: "Hard",
    estimatedDuration: "10 minutes",
    scoreType: "time",
    path: "/sudoku",
    Icon: Grid3X3,
    colorClass: "text-indigo-400 bg-indigo-400/10",
    gradientClass: "from-indigo-400/20 to-purple-500/20"
  },
  {
    id: "target-click",
    name: "Target Click",
    description: "Aim Trainer. Click 20 targets as fast as possible.",
    rules: [
      "Click the 'Start Training' button to begin.",
      "A target will appear somewhere on the screen.",
      "Click it as fast as you can.",
      "Repeat until you've hit all 20 targets."
    ],
    category: "Skill",
    difficulty: "Medium",
    estimatedDuration: "30 seconds",
    scoreType: "time",
    path: "/target-click",
    Icon: Zap,
    colorClass: "text-blue-400 bg-blue-400/10",
    gradientClass: "from-blue-400/20 to-cyan-500/20"
  },
  {
    id: "falling-tiles",
    name: "Falling Tiles",
    description: "Click the black tiles before they hit the bottom of the screen.",
    rules: [
      "Tiles will fall from the top of the screen.",
      "Click the lowest black tile in the sequence.",
      "Tap black tiles from bottom to top. Missing a tile, tapping out of order, or tapping empty space ends the game.",
      "Survive as long as possible to get a high score."
    ],
    category: "Quick",
    difficulty: "Medium",
    estimatedDuration: "1 minute",
    scoreType: "score",
    path: "/falling-tiles",
    Icon: Zap,
    colorClass: "text-blue-400 bg-blue-400/10",
    gradientClass: "from-blue-400/20 to-indigo-500/20"
  },
  {
    id: "number-rush",
    name: "Number Rush",
    description: "Click numbers 1 to 20 in order as fast as possible.",
    rules: [
      "A grid of numbers from 1 to 20 will appear in random positions.",
      "Click the number 1 to start the timer.",
      "Click the remaining numbers in exact sequential order (2, 3, 4...).",
      "Finish by clicking 20 as fast as possible!"
    ],
    category: "Speed",
    difficulty: "Medium",
    estimatedDuration: "1 minute",
    scoreType: "time",
    path: "/number-rush",
    Icon: Hash,
    colorClass: "text-red-400 bg-red-400/10",
    gradientClass: "from-red-400/20 to-rose-600/20"
  },
  {
    id: "memory",
    name: "Memory Match",
    description: "Find all the matching pairs of cards in the fewest moves.",
    rules: [
      "Click a card to reveal its hidden icon.",
      "Click a second card to see if it matches.",
      "If they match, they stay face up.",
      "If they don't, they flip back over.",
      "Match all 4 pairs in the fastest time and fewest moves."
    ],
    category: "Puzzle",
    difficulty: "Medium",
    estimatedDuration: "2 minutes",
    scoreType: "time", // Alternatively could track lowest moves
    path: "/memory",
    Icon: Brain,
    colorClass: "text-purple-400 bg-purple-400/10",
    gradientClass: "from-purple-400/20 to-fuchsia-600/20"
  },
  {
    id: "typing",
    name: "Typing Race",
    description: "Test your typing speed and accuracy with quotes.",
    rules: [
      "Start typing the displayed quote to begin the timer.",
      "Type exactly what you see. Red text indicates typos.",
      "Your Words Per Minute (WPM) and accuracy are tracked live.",
      "Finish the quote to log your score."
    ],
    category: "Skill",
    difficulty: "Hard",
    estimatedDuration: "2 minutes",
    scoreType: "score", // WPM
    path: "/typing",
    Icon: Keyboard,
    colorClass: "text-indigo-400 bg-indigo-400/10",
    gradientClass: "from-indigo-400/20 to-blue-600/20"
  },
  {
    id: "snake",
    name: "Snake",
    description: "The classic snake game. Eat food to grow and don't hit the walls!",
    rules: [
      "Use Arrow Keys (or WASD) to change the snake's direction.",
      "Guide the snake to eat the red food.",
      "Each time you eat, you grow longer and gain 10 points.",
      "If you hit the wall or bite your own tail, it's game over!"
    ],
    category: "Classic",
    difficulty: "Medium",
    estimatedDuration: "3 minutes",
    scoreType: "score",
    path: "/snake",
    Icon: PlaySquare,
    colorClass: "text-green-400 bg-green-400/10",
    gradientClass: "from-green-400/20 to-emerald-600/20"
  },
  {
    id: "bounce",
    name: "Bounce",
    description: "The classic Nokia red ball game. Collect all golden rings and reach the exit gate!",
    rules: [
      "Use Arrow Keys (or WASD / Nokia keypad 2, 4, 6) or touch directly on the Nokia screen.",
      "Collect all golden hoops in the level to open the exit gate.",
      "Avoid spikes that will pop your ball! Watch out for deep water unless you find the big ball pump.",
      "Use trampolines for high jumps and enter the open gate to clear each level.",
      "Pro tip: Entering 787898 on the Nokia keypad activates God Mode!"
    ],
    category: "Classic",
    difficulty: "Medium",
    estimatedDuration: "3 minutes",
    scoreType: "score",
    path: "/bounce",
    Icon: CircleDot,
    colorClass: "text-red-400 bg-red-400/10",
    gradientClass: "from-red-500/20 to-orange-500/20"
  },
  {
    id: "space-impact",
    name: "Space Impact",
    description: "The iconic Nokia horizontal space shooter! Pilot your starfighter, blast alien armadas, and destroy giant sector bosses.",
    rules: [
      "Use Arrow Keys (or Nokia keypad 2: Up, 8: Down, 4: Left, 6: Right) or touch & drag directly on the Nokia screen.",
      "Press 5 / Navi-Key / Space to fire primary blasters (auto-fire when held).",
      "Press 0 / * / C or tap the HUD special icon to launch Missiles, Lasers, or Screen EMP Bombs.",
      "Defeat the Chapter Boss at the end of each sector to advance to the next level.",
      "Pro tip: Entering 787898 on the Nokia keypad activates God Mode!"
    ],
    category: "Classic",
    difficulty: "Medium",
    estimatedDuration: "3 minutes",
    scoreType: "score",
    path: "/space-impact",
    Icon: Rocket,
    colorClass: "text-emerald-400 bg-emerald-400/10",
    gradientClass: "from-emerald-500/20 to-teal-500/20"
  },
  {
    id: "prince-of-persia",
    name: "Prince of Persia",
    description: "The Forgotten Sands - Classic Nokia Java ME platformer! Acrobatic leaps, sword combat, Sands of Time rewind, and water freezing powers.",
    rules: [
      "Use Arrow Keys (or Nokia keypad 4: Left, 6: Right, 2: Jump/Climb, 8: Roll) or touch directly on the screen.",
      "Press 5 / Navi-Key / Space to strike enemies and break clay pots with sword combos.",
      "Hold 0 / Right Softkey or the HUD Hourglass to Rewind Time when in danger!",
      "Press 7 or tap the Frost Gem to Freeze Water spouts into solid climbable crystal ice.",
      "Pro tip: Entering 787898 on the Nokia keypad activates God Mode & Infinite Sands!"
    ],
    category: "Classic",
    difficulty: "Hard",
    estimatedDuration: "5 minutes",
    scoreType: "score",
    path: "/prince-of-persia",
    Icon: Swords,
    colorClass: "text-amber-400 bg-amber-400/10",
    gradientClass: "from-amber-500/20 to-orange-500/20"
  },
  {
    id: "rapid-roll",
    name: "Rapid Roll",
    description: "The iconic Nokia falling ball survival game! Descend through moving conveyor belts, avoid deadly spikes, and collect hearts to stay alive.",
    rules: [
      "Use Arrow Keys (or Nokia keypad 4: Left, 6: Right, 5: Drop/Brake) or touch left/right on screen.",
      "Stay on green and special platforms as they rise upwards.",
      "Avoid spike platforms and don't get pushed into the ceiling spikes!",
      "Collect floating Red Hearts to restore lives and Gold Stars for bonus points.",
      "Pro tip: Entering 787898 on the Nokia keypad activates God Mode!"
    ],
    category: "Classic",
    difficulty: "Medium",
    estimatedDuration: "2 minutes",
    scoreType: "score",
    path: "/rapid-roll",
    Icon: Disc,
    colorClass: "text-emerald-400 bg-emerald-400/10",
    gradientClass: "from-emerald-500/20 to-teal-500/20"
  },
  {
    id: "asphalt",
    name: "Asphalt: Urban GT",
    description: "Gameloft's legendary 2D retro street racer! Weave through highway traffic, ignite nitro boosts, and outrun the police cruisers.",
    rules: [
      "Use Arrow Keys (or Nokia keypad 4: Left, 6: Right, 2: Accel, 8: Brake) or touch screen sides to steer.",
      "Press 5 / Navi-Key / Space to trigger high-speed Nitro Boost!",
      "Overtake traffic cars and collect Nitro bottles & Cash bags.",
      "Avoid crashing into civilian cars and outrun the pursuing police cruiser.",
      "Pro tip: Entering 787898 on the Nokia keypad activates God Mode & Infinite Nitro!"
    ],
    category: "Classic",
    difficulty: "Medium",
    estimatedDuration: "3 minutes",
    scoreType: "score",
    path: "/asphalt",
    Icon: Car,
    colorClass: "text-red-400 bg-red-400/10",
    gradientClass: "from-red-500/20 to-orange-500/20"
  },
  {
    id: "diamond-rush",
    name: "Diamond Rush",
    description: "Gameloft's legendary ancient temple adventure! Dig through soft soil, push rolling boulders, squash snakes, and gather glowing diamonds.",
    rules: [
      "Use Arrow Keys (or Nokia keypad 2, 4, 6, 8) or touch directional pads to explore.",
      "Dig through soft dirt to reach sparkling rubies and blue diamonds.",
      "Push heavy boulders into empty spaces or drop them to squash temple cobras!",
      "Watch out: boulders fall with gravity and roll off curved rocks.",
      "Collect all required diamonds to unlock the ancient exit gate and escape!",
      "Pro tip: Entering 787898 on the Nokia keypad unlocks gates and activates God Mode!"
    ],
    category: "Classic",
    difficulty: "Hard",
    estimatedDuration: "4 minutes",
    scoreType: "score",
    path: "/diamond-rush",
    Icon: Gem,
    colorClass: "text-cyan-400 bg-cyan-400/10",
    gradientClass: "from-cyan-500/20 to-blue-500/20"
  },
  {
    id: "word-guess",
    name: "Word Scramble",
    description: "Unscramble the letters to find the hidden word.",
    rules: [
      "You will be given a scrambled word.",
      "Click the letters in the correct order to spell the word.",
      "Use Undo letter to correct a mistake. The clue gives you the first letter.",
      "Find the word to win!"
    ],
    category: "Word",
    difficulty: "Medium",
    estimatedDuration: "5 minutes",
    scoreType: "win-loss",
    path: "/word-guess",
    Icon: Type,
    colorClass: "text-orange-400 bg-orange-400/10",
    gradientClass: "from-orange-400/20 to-amber-600/20"
  },
  {
    id: "2048",
    name: "2048",
    description: "Join the numbers and get to the 2048 tile!",
    rules: [
      "Use arrow keys or swipe to move tiles.",
      "Tiles with the same number merge into one when they touch.",
      "Add them up to reach 2048!"
    ],
    category: "Puzzle",
    difficulty: "Hard",
    estimatedDuration: "10 minutes",
    scoreType: "score",
    path: "/2048",
    Icon: Grid3X3,
    colorClass: "text-yellow-400 bg-yellow-400/10",
    gradientClass: "from-yellow-300/20 to-orange-500/20"
  },
  {
    id: "knife-spin",
    name: "Knife Spin",
    description: "Stick every blade into the spinning log without hitting another knife.",
    rules: [
      "Tap, click, or press Space to throw a knife upward into the spinning wheel.",
      "Avoid colliding with pre-stuck obstacles or your own embedded blades.",
      "Slice rim fruit for bonus points and defeat Boss rotors every 5 stages."
    ],
    category: "Arcade",
    difficulty: "Medium",
    estimatedDuration: "2 minutes",
    scoreType: "score",
    path: "/knife-spin",
    Icon: Swords,
    colorClass: "text-amber-400 bg-amber-400/10",
    gradientClass: "from-amber-400/20 to-red-500/20"
  },
  {
    id: "ninja-fruit-slice",
    name: "Ninja Fruit Slice",
    description: "Swipe fast across airborne fruit to rack up multi-slice combos.",
    rules: [
      "Drag or swipe across fruits to slice them mid-air before they fall.",
      "Chain 3 or more fruits in a single swipe for combo bonus points.",
      "Never slice a black bomb — 3 missed fruits or 1 bomb ends the run."
    ],
    category: "Arcade",
    difficulty: "Medium",
    estimatedDuration: "2 minutes",
    scoreType: "score",
    path: "/ninja-fruit-slice",
    Icon: Flame,
    colorClass: "text-rose-400 bg-rose-400/10",
    gradientClass: "from-rose-400/20 to-orange-500/20"
  },
  {
    id: "watermelon-fruit",
    name: "Watermelon Merge",
    description: "Drop matching fruit and merge chains all the way to a giant Watermelon.",
    rules: [
      "Move horizontally to aim, then tap or click to drop the fruit into the crate.",
      "Identical fruits collide and fuse into the next larger tier.",
      "Keep the stack below the dashed danger line as long as possible."
    ],
    category: "Puzzle",
    difficulty: "Medium",
    estimatedDuration: "5 minutes",
    scoreType: "score",
    path: "/watermelon-fruit",
    Icon: CircleDot,
    colorClass: "text-emerald-400 bg-emerald-400/10",
    gradientClass: "from-emerald-400/20 to-lime-500/20"
  },
  {
    id: "ball-blast",
    name: "Ball Blast",
    description: "Aim your cannon to shatter descending numbered brick waves.",
    rules: [
      "Drag on the field or use Left/Right (A/D) keys to aim your cannon volley.",
      "Release or press Space to fire — each hit reduces a block's HP counter.",
      "Collect glowing (+) rings to add extra balls to your volley."
    ],
    category: "Arcade",
    difficulty: "Medium",
    estimatedDuration: "3 minutes",
    scoreType: "score",
    path: "/ball-blast",
    Icon: Rocket,
    colorClass: "text-sky-400 bg-sky-400/10",
    gradientClass: "from-sky-400/20 to-indigo-500/20"
  },
  {
    id: "block-snap",
    name: "Block Snap",
    description: "Fit polyomino pieces onto the 10x10 board and clear full rows or columns.",
    rules: [
      "Pick one of the three pieces in your tray, then tap any valid board cell.",
      "Complete horizontal rows or vertical columns to clear lines for points.",
      "Game ends when none of the remaining tray pieces fit anywhere on the board."
    ],
    category: "Puzzle",
    difficulty: "Medium",
    estimatedDuration: "5 minutes",
    scoreType: "score",
    path: "/block-snap",
    Icon: Grid3X3,
    colorClass: "text-indigo-400 bg-indigo-400/10",
    gradientClass: "from-indigo-400/20 to-cyan-500/20"
  },
  {
    id: "color-sort",
    name: "Color Cascade Sort",
    description: "Pour matching liquid layers between glass tubes until every color is pure.",
    rules: [
      "Tap a tube to pick up its top color layer, then tap a destination tube.",
      "You can only pour onto an empty tube or a matching top color with room.",
      "Use Undo, Restart, or +1 Extra Tube whenever a tricky level jams."
    ],
    category: "Puzzle",
    difficulty: "Medium",
    estimatedDuration: "4 minutes",
    scoreType: "score",
    path: "/color-sort",
    Icon: Droplets,
    colorClass: "text-cyan-400 bg-cyan-400/10",
    gradientClass: "from-cyan-400/20 to-violet-500/20"
  },
  {
    id: "glaze-glide",
    name: "Glaze Glide",
    description: "Swipe to slide the paint roller across walls and glaze every floor tile.",
    rules: [
      "Swipe or press Arrow/WASD keys to glide straight until hitting a wall.",
      "Every tile you cross lights up in bright neon glaze.",
      "Coat 100% of the open maze tiles to unlock the next board."
    ],
    category: "Puzzle",
    difficulty: "Easy",
    estimatedDuration: "3 minutes",
    scoreType: "score",
    path: "/glaze-glide",
    Icon: Paintbrush,
    colorClass: "text-pink-400 bg-pink-400/10",
    gradientClass: "from-pink-400/20 to-purple-500/20"
  },
  {
    id: "lilypad-frenzy",
    name: "Lily Pad Frenzy",
    description: "Aim the center frog shooter and pop marble chains before they reach the pit.",
    rules: [
      "Aim and click or tap to launch the loaded colored marble into the spiral chain.",
      "Matching 3 or more adjacent marbles of the same color pops the cluster.",
      "Right-click, press Space, or tap Swap to switch between active and queued colors."
    ],
    category: "Arcade",
    difficulty: "Hard",
    estimatedDuration: "4 minutes",
    scoreType: "score",
    path: "/lilypad-frenzy",
    Icon: Disc,
    colorClass: "text-lime-400 bg-lime-400/10",
    gradientClass: "from-lime-400/20 to-teal-500/20"
  },
]
