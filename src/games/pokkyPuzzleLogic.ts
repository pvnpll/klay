// Pure, testable puzzle engines for Block Snap, Color Cascade Sort, and Glaze Glide

// ============================================================================
// 1. BLOCK SNAP (10x10 ENDLESS POLYOMINO PLACEMENT)
// ============================================================================
export const BLOCK_GRID_SIZE = 10

export interface PolyominoShape {
  id: string
  cells: [number, number][] // relative [dr, dc]
  color: string
}

export const BLOCK_SHAPES: PolyominoShape[] = [
  { id: 'dot', cells: [[0, 0]], color: '#38bdf8' },
  { id: 'h2', cells: [[0, 0], [0, 1]], color: '#34d399' },
  { id: 'v2', cells: [[0, 0], [1, 0]], color: '#34d399' },
  { id: 'h3', cells: [[0, 0], [0, 1], [0, 2]], color: '#a78bfa' },
  { id: 'v3', cells: [[0, 0], [1, 0], [2, 0]], color: '#a78bfa' },
  { id: 'h4', cells: [[0, 0], [0, 1], [0, 2], [0, 3]], color: '#f472b6' },
  { id: 'v4', cells: [[0, 0], [1, 0], [2, 0], [3, 0]], color: '#f472b6' },
  { id: 'sq2', cells: [[0, 0], [0, 1], [1, 0], [1, 1]], color: '#facc15' },
  { id: 'sq3', cells: [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2], [2, 0], [2, 1], [2, 2]], color: '#fb7185' },
  { id: 'l3a', cells: [[0, 0], [1, 0], [1, 1]], color: '#fb923c' },
  { id: 'l3b', cells: [[0, 1], [1, 0], [1, 1]], color: '#fb923c' },
  { id: 'l3c', cells: [[0, 0], [0, 1], [1, 0]], color: '#22d3ee' },
  { id: 't4', cells: [[0, 0], [0, 1], [0, 2], [1, 1]], color: '#818cf8' },
]

export function createEmptyBlockBoard(): (string | null)[][] {
  return Array.from({ length: BLOCK_GRID_SIZE }, () => Array(BLOCK_GRID_SIZE).fill(null))
}

export function canPlaceBlockShape(
  board: (string | null)[][],
  shape: PolyominoShape,
  baseR: number,
  baseC: number,
): boolean {
  for (const [dr, dc] of shape.cells) {
    const r = baseR + dr
    const c = baseC + dc
    if (r < 0 || r >= BLOCK_GRID_SIZE || c < 0 || c >= BLOCK_GRID_SIZE) return false
    if (board[r][c] !== null) return false
  }
  return true
}

export function placeBlockShape(
  board: (string | null)[][],
  shape: PolyominoShape,
  baseR: number,
  baseC: number,
): { nextBoard: (string | null)[][]; clearedLines: number; points: number } | null {
  if (!canPlaceBlockShape(board, shape, baseR, baseC)) return null
  const nextBoard = board.map(row => [...row])
  for (const [dr, dc] of shape.cells) {
    nextBoard[baseR + dr][baseC + dc] = shape.color
  }

  const fullRows: number[] = []
  for (let r = 0; r < BLOCK_GRID_SIZE; r++) {
    if (nextBoard[r].every(cell => cell !== null)) fullRows.push(r)
  }
  const fullCols: number[] = []
  for (let c = 0; c < BLOCK_GRID_SIZE; c++) {
    if (nextBoard.every(row => row[c] !== null)) fullCols.push(c)
  }

  for (const r of fullRows) {
    for (let c = 0; c < BLOCK_GRID_SIZE; c++) nextBoard[r][c] = null
  }
  for (const c of fullCols) {
    for (let r = 0; r < BLOCK_GRID_SIZE; r++) nextBoard[r][c] = null
  }

  const clearedLines = fullRows.length + fullCols.length
  const lineBonus = clearedLines > 0 ? clearedLines * 10 + (clearedLines > 1 ? clearedLines * 6 : 0) : 0
  return {
    nextBoard,
    clearedLines,
    points: shape.cells.length + lineBonus,
  }
}

export function hasAnyValidBlockMove(
  board: (string | null)[][],
  tray: (PolyominoShape | null)[],
): boolean {
  for (const shape of tray) {
    if (!shape) continue
    for (let r = 0; r < BLOCK_GRID_SIZE; r++) {
      for (let c = 0; c < BLOCK_GRID_SIZE; c++) {
        if (canPlaceBlockShape(board, shape, r, c)) return true
      }
    }
  }
  return false
}

// ============================================================================
// 2. COLOR CASCADE SORT (TUBE POUR LOGIC + SOLVABLE LEVEL GENERATOR)
// ============================================================================
export const TUBE_CAP = 4

export function canPourTube(from: string[], to: string[]): boolean {
  if (!from.length || to.length >= TUBE_CAP) return false
  if (from.length === TUBE_CAP && from.every(c => c === from[0])) return false // Don't needlessly move solved tube to empty tube
  if (!to.length) return true
  return from[from.length - 1] === to[to.length - 1]
}

export function applyTubePour(
  tubes: string[][],
  fromIdx: number,
  toIdx: number,
): string[][] | null {
  if (fromIdx === toIdx) return null
  const from = tubes[fromIdx]
  const to = tubes[toIdx]
  if (!from || !to) return null
  if (!canPourTube(from, to)) return null
  const topColor = from[from.length - 1]

  const next = tubes.map(t => [...t])
  while (
    next[fromIdx].length > 0 &&
    next[fromIdx][next[fromIdx].length - 1] === topColor &&
    next[toIdx].length < TUBE_CAP
  ) {
    next[toIdx].push(next[fromIdx].pop()!)
  }
  return next
}

export function isWaterSortComplete(tubes: readonly string[][]): boolean {
  return tubes.every(
    t => t.length === 0 || (t.length === TUBE_CAP && t.every(c => c === t[0])),
  )
}

export function generateWaterSortLevel(levelNum: number): string[][] {
  const colorCount = Math.min(7, 3 + Math.floor((levelNum - 1) / 3))
  const emptyTubes = 2
  const allColors = ['rose', 'sky', 'emerald', 'amber', 'violet', 'orange', 'cyan']
  const palette = allColors.slice(0, colorCount)

  // Start solved and apply valid random mixing swaps until thoroughly mixed (never trivial)
  const pool: string[] = []
  for (const c of palette) {
    for (let k = 0; k < TUBE_CAP; k++) pool.push(c)
  }

  for (let attempt = 0; attempt < 20; attempt++) {
    const shuffled = [...pool]
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
    }
    const tubes: string[][] = []
    for (let i = 0; i < colorCount; i++) {
      tubes.push(shuffled.slice(i * TUBE_CAP, (i + 1) * TUBE_CAP))
    }
    for (let e = 0; e < emptyTubes; e++) tubes.push([])
    if (!isWaterSortComplete(tubes)) return tubes
  }
  return [
    ['rose', 'sky', 'rose', 'sky'],
    ['sky', 'rose', 'sky', 'rose'],
    [],
    [],
  ]
}

// ============================================================================
// 3. GLAZE GLIDE (SLIDE-UNTIL-WALL PAINT PUZZLE)
// ============================================================================
export interface GlazeLevel {
  name: string
  rows: number
  cols: number
  walls: string[] // "r,c" wall coordinates
  start: [number, number]
  accent: string
}

export const GLAZE_LEVELS: GlazeLevel[] = [
  {
    name: 'Studio Warmup',
    rows: 5,
    cols: 5,
    start: [0, 0],
    walls: ['0,1', '3,2', '3,3', '4,0'],
    accent: '#38bdf8',
  },
  {
    name: 'Courtyard Twist',
    rows: 5,
    cols: 5,
    start: [2, 2],
    walls: ['0,1', '1,3', '3,0', '4,4'],
    accent: '#f472b6',
  },
  {
    name: 'Stepping Stones',
    rows: 6,
    cols: 6,
    start: [0, 0],
    walls: ['1,4', '2,0', '2,1', '3,2', '4,1', '5,3'],
    accent: '#34d399',
  },
  {
    name: 'Lantern Maze',
    rows: 6,
    cols: 6,
    start: [5, 0],
    walls: ['0,0', '0,4', '2,2', '3,0', '3,1', '3,2', '4,5'],
    accent: '#fb923c',
  },
  {
    name: 'Kiln Crossings',
    rows: 6,
    cols: 6,
    start: [0, 5],
    walls: ['0,2', '0,3', '2,0', '2,2', '2,4', '3,4', '3,5'],
    accent: '#a78bfa',
  },
  {
    name: 'Mosaic Heart',
    rows: 7,
    cols: 7,
    start: [3, 3],
    walls: ['0,0', '0,5', '1,5', '2,1', '2,3', '3,6', '4,6', '5,1', '5,4', '6,3'],
    accent: '#fb7185',
  },
]

export type GlideDir = 'up' | 'down' | 'left' | 'right'

export function glideBead(
  level: GlazeLevel,
  glazed: ReadonlySet<string>,
  pos: [number, number],
  dir: GlideDir,
): { nextPos: [number, number]; nextGlazed: Set<string>; moved: boolean } {
  const dr = dir === 'up' ? -1 : dir === 'down' ? 1 : 0
  const dc = dir === 'left' ? -1 : dir === 'right' ? 1 : 0
  const wallSet = new Set(level.walls)
  const nextGlazed = new Set(glazed)
  let [r, c] = pos
  nextGlazed.add(`${r},${c}`)
  let moved = false

  while (true) {
    const nr = r + dr
    const nc = c + dc
    if (nr < 0 || nr >= level.rows || nc < 0 || nc >= level.cols) break
    if (wallSet.has(`${nr},${nc}`)) break
    r = nr
    c = nc
    nextGlazed.add(`${r},${c}`)
    moved = true
  }

  return { nextPos: [r, c], nextGlazed, moved }
}
