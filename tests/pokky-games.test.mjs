import assert from 'node:assert/strict'
import test from 'node:test'
import {
  BLOCK_GRID_SIZE,
  BLOCK_SHAPES,
  applyTubePour,
  canPourTube,
  createEmptyBlockBoard,
  generateWaterSortLevel,
  GLAZE_LEVELS,
  glideBead,
  hasAnyValidBlockMove,
  isWaterSortComplete,
  placeBlockShape,
} from '../src/games/pokkyPuzzleLogic.ts'

test('Block Snap places pieces, clears completed rows/cols, and detects game over', () => {
  const empty = createEmptyBlockBoard()
  const dot = BLOCK_SHAPES.find(s => s.id === 'dot')
  const h3 = BLOCK_SHAPES.find(s => s.id === 'h3')
  const sq2 = BLOCK_SHAPES.find(s => s.id === 'sq2')
  assert.ok(dot && h3 && sq2)

  // Reject out-of-bounds placement
  assert.equal(placeBlockShape(empty, h3, 0, BLOCK_GRID_SIZE - 1), null)

  // Valid placement scores cell count
  const placed = placeBlockShape(empty, h3, 0, 0)
  assert.ok(placed)
  assert.equal(placed.clearedLines, 0)
  assert.equal(placed.points, 3)

  // Overlap rejected
  assert.equal(placeBlockShape(placed.nextBoard, dot, 0, 1), null)

  // Completing row 0 (fill 0..8 first, place dot at 0,9)
  const almostFullRow = createEmptyBlockBoard()
  for (let c = 0; c < BLOCK_GRID_SIZE - 1; c++) {
    almostFullRow[0][c] = '#38bdf8'
  }
  const cleared = placeBlockShape(almostFullRow, dot, 0, BLOCK_GRID_SIZE - 1)
  assert.ok(cleared)
  assert.equal(cleared.clearedLines, 1)
  assert.ok(cleared.points > 1)
  assert.equal(cleared.nextBoard[0].every(cell => cell === null), true)

  // Game over check when tray only has 2x2 and 1 empty cell left
  const fullExceptOne = Array.from({ length: BLOCK_GRID_SIZE }, () =>
    Array(BLOCK_GRID_SIZE).fill('#fff'),
  )
  fullExceptOne[9][9] = null
  assert.equal(hasAnyValidBlockMove(fullExceptOne, [sq2]), false)
  assert.equal(hasAnyValidBlockMove(fullExceptOne, [dot]), true)
})

test('Color Cascade Sort validates pours, pours contiguous layers, and detects completion', () => {
  assert.equal(canPourTube(['rose', 'sky'], ['sky']), true)
  assert.equal(canPourTube(['rose', 'sky'], ['emerald']), false)
  assert.equal(canPourTube(['rose', 'sky'], ['sky', 'sky', 'sky', 'sky']), false)
  // Solved single-color tube should not pointlessly pour into an empty tube
  assert.equal(canPourTube(['rose', 'rose', 'rose', 'rose'], []), false)
  assert.equal(applyTubePour([['rose', 'rose', 'rose', 'rose'], []], 0, 1), null)

  const initial = [
    ['rose', 'sky', 'sky'],
    ['emerald', 'sky'],
    [],
  ]
  const poured = applyTubePour(initial, 0, 1)
  assert.ok(poured)
  assert.deepEqual(poured[0], ['rose'])
  assert.deepEqual(poured[1], ['emerald', 'sky', 'sky', 'sky'])
  // Original arrays must remain untouched
  assert.deepEqual(initial[0], ['rose', 'sky', 'sky'])

  assert.equal(isWaterSortComplete(poured), false)
  assert.equal(
    isWaterSortComplete([
      ['rose', 'rose', 'rose', 'rose'],
      ['sky', 'sky', 'sky', 'sky'],
      [],
    ]),
    true,
  )

  const lvl1 = generateWaterSortLevel(1)
  assert.equal(lvl1.length, 5) // 3 colors + 2 empty tubes
  assert.equal(isWaterSortComplete(lvl1), false)
  assert.equal(lvl1.filter(t => t.length === 0).length, 2)
})

test('Glaze Glide slides until hitting walls/bounds and tracks painted tiles', () => {
  const level = GLAZE_LEVELS[0]
  assert.ok(level)
  const startKey = `${level.start[0]},${level.start[1]}`
  const initialGlazed = new Set([startKey])

  // From [0,0] on level 0, up is edge-blocked -> moved: false
  const blocked = glideBead(level, initialGlazed, level.start, 'up')
  assert.equal(blocked.moved, false)
  assert.deepEqual(blocked.nextPos, level.start)

  // Moving right along open top row reaches col 4 and paints all 5 tiles in a level-free test, or sliding down on level 0
  const slidDown = glideBead(level, initialGlazed, level.start, 'down')
  assert.equal(slidDown.moved, true)
  assert.deepEqual(slidDown.nextPos, [3, 0])
  assert.equal(slidDown.nextGlazed.size, 4)
})

test('All Glaze Glide levels are mathematically solvable via state-space BFS', () => {
  const dirs = ['up', 'down', 'left', 'right']
  for (const level of GLAZE_LEVELS) {
    const totalOpen = level.rows * level.cols - level.walls.length
    const init = new Set([`${level.start[0]},${level.start[1]}`])
    const keyOf = (pos, set) => `${pos[0]},${pos[1]}|${Array.from(set).sort().join(';')}`
    const queue = [{ pos: level.start, glazed: init, moves: 0 }]
    const seen = new Set([keyOf(level.start, init)])
    let solvedMoves = -1

    while (queue.length > 0 && seen.size < 120000) {
      const cur = queue.shift()
      if (cur.glazed.size >= totalOpen) {
        solvedMoves = cur.moves
        break
      }
      for (const d of dirs) {
        const next = glideBead(level, cur.glazed, cur.pos, d)
        if (!next.moved) continue
        const k = keyOf(next.nextPos, next.nextGlazed)
        if (!seen.has(k)) {
          seen.add(k)
          queue.push({ pos: next.nextPos, glazed: next.nextGlazed, moves: cur.moves + 1 })
        }
      }
    }
    assert.ok(solvedMoves > 0, `Glaze level "${level.name}" must be solvable`)
  }
})
