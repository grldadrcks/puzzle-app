import { useState, useRef } from 'react'
import { sfx } from '../lib/sounds'
import { getBest, updateBest } from '../lib/scores'

const COLS = 6
const ROWS = 8
const MAX_MOVES = 30
const GEMS = ['🔴','🟠','🟡','🟢','🔵','🟣']

function makeGrid() {
  let grid
  do {
    grid = Array(ROWS).fill(null).map(() =>
      Array(COLS).fill(null).map(() => randomGem())
    )
  } while (findMatches(grid).length > 0)
  return grid
}

function randomGem() {
  const r = Math.random()
  if (r < 0.04) return '💣'
  if (r < 0.08) return '⚡'
  return GEMS[Math.floor(Math.random() * GEMS.length)]
}

function findMatches(grid) {
  const matched = new Set()
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS - 2; c++) {
      if (!grid[r][c] || !GEMS.includes(grid[r][c])) continue
      if (grid[r][c] === grid[r][c+1] && grid[r][c] === grid[r][c+2]) {
        let end = c + 2
        while (end + 1 < COLS && grid[r][end+1] === grid[r][c]) end++
        for (let i = c; i <= end; i++) matched.add(`${r},${i}`)
      }
    }
  }
  for (let c = 0; c < COLS; c++) {
    for (let r = 0; r < ROWS - 2; r++) {
      if (!grid[r][c] || !GEMS.includes(grid[r][c])) continue
      if (grid[r][c] === grid[r+1][c] && grid[r][c] === grid[r+2][c]) {
        let end = r + 2
        while (end + 1 < ROWS && grid[end+1][c] === grid[r][c]) end++
        for (let i = r; i <= end; i++) matched.add(`${i},${c}`)
      }
    }
  }
  return [...matched].map(k => k.split(',').map(Number))
}

function applyGravity(grid) {
  const next = grid.map(row => [...row])
  for (let c = 0; c < COLS; c++) {
    let write = ROWS - 1
    for (let r = ROWS - 1; r >= 0; r--) {
      if (next[r][c]) { next[write][c] = next[r][c]; if (write !== r) next[r][c] = null; write-- }
    }
    while (write >= 0) { next[write][c] = null; write-- }
  }
  return next
}

function fillGrid(grid) {
  return grid.map(row => row.map(cell => cell || randomGem()))
}

function swapCells(grid, r1, c1, r2, c2) {
  const next = grid.map(row => [...row]);
  [next[r1][c1], next[r2][c2]] = [next[r2][c2], next[r1][c1]]
  return next
}

export default function Match3({ onBack }) {
  const [grid, setGrid] = useState(makeGrid)
  const [selected, setSelected] = useState(null)
  const [score, setScore] = useState(0)
  const [movesLeft, setMovesLeft] = useState(MAX_MOVES)
  const [gameOver, setGameOver] = useState(false)
  const [animating, setAnimating] = useState(false)
  const [clearing, setClearing] = useState([])
  const [swapAnim, setSwapAnim] = useState(null)
  const [lastPts, setLastPts] = useState(null)
  const [bestScore, setBestScore] = useState(() => getBest('match3_best_score'))
  const lastPtsTimer = useRef(null)
  const gridRef = useRef(grid)
  gridRef.current = grid

  function showPts(pts) {
    clearTimeout(lastPtsTimer.current)
    setLastPts(pts)
    lastPtsTimer.current = setTimeout(() => setLastPts(null), 1200)
  }

  function resolve(g, addScore = 0) {
    const matches = findMatches(g)
    if (matches.length === 0) {
      setGrid(g)
      setClearing([])
      setAnimating(false)
      if (addScore > 0) {
        setScore(s => {
          const ns = s + addScore
          if (updateBest('match3_best_score', ns, true)) setBestScore(ns)
          return ns
        })
        showPts(addScore)
      }
      return
    }
    setClearing(matches)
    setAnimating(true)
    sfx.match()
    navigator.vibrate?.(15)
    const pts = matches.length * 10
    setTimeout(() => {
      let next = g.map(row => [...row])
      matches.forEach(([r, c]) => { next[r][c] = null })
      next = applyGravity(next)
      next = fillGrid(next)
      setGrid(next)
      resolve(next, addScore + pts)
    }, 320)
  }

  function activateBomb(br, bc) {
    sfx.special()
    navigator.vibrate?.([20, 20, 60])
    const cells = []
    for (let dr = -1; dr <= 1; dr++)
      for (let dc = -1; dc <= 1; dc++) {
        const nr = br + dr, nc = bc + dc
        if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) cells.push([nr, nc])
      }
    setAnimating(true)
    setClearing(cells)
    const pts = cells.length * 15
    setTimeout(() => {
      let next = gridRef.current.map(row => [...row])
      cells.forEach(([r, c]) => { next[r][c] = null })
      next = applyGravity(next)
      next = fillGrid(next)
      setGrid(next)
      setClearing([])
      resolve(next, pts)
    }, 320)
  }

  function activateLightning(lr) {
    sfx.special()
    navigator.vibrate?.([20, 20, 60])
    const cells = Array.from({ length: COLS }, (_, c) => [lr, c])
    setAnimating(true)
    setClearing(cells)
    const pts = COLS * 20
    setTimeout(() => {
      let next = gridRef.current.map(row => [...row])
      cells.forEach(([r, c]) => { next[r][c] = null })
      next = applyGravity(next)
      next = fillGrid(next)
      setGrid(next)
      setClearing([])
      resolve(next, pts)
    }, 320)
  }

  function tap(r, c) {
    if (animating || gameOver) return
    if (!selected) {
      sfx.tap(); navigator.vibrate?.(8)
      setSelected([r, c]); return
    }
    const [sr, sc] = selected
    if (sr === r && sc === c) { setSelected(null); return }
    const dr = Math.abs(r - sr), dc = Math.abs(c - sc)
    if (dr + dc !== 1) { setSelected([r, c]); return }

    setSelected(null)
    const gem1 = grid[sr][sc], gem2 = grid[r][c]

    // Special gem activation (free, no move cost)
    if (gem1 === '💣' || gem2 === '💣') {
      const [br, bc] = gem1 === '💣' ? [sr, sc] : [r, c]
      activateBomb(br, bc); return
    }
    if (gem1 === '⚡' || gem2 === '⚡') {
      const lr = gem1 === '⚡' ? sr : r
      activateLightning(lr); return
    }

    const swapped = swapCells(grid, sr, sc, r, c)
    const matches = findMatches(swapped)

    setSwapAnim({ r1: sr, c1: sc, r2: r, c2: c })
    setAnimating(true)

    if (matches.length === 0) {
      // Bounce back — animate to swapped position then back
      setTimeout(() => {
        setSwapAnim(null)  // CSS transition animates back to original
        setTimeout(() => setAnimating(false), 150)
      }, 150)
      sfx.wrong()
      return
    }

    // Valid swap — costs a move
    const newMoves = movesLeft - 1
    setMovesLeft(newMoves)
    sfx.slide()
    setTimeout(() => {
      setSwapAnim(null)
      resolve(swapped)
      if (newMoves <= 0) setTimeout(() => setGameOver(true), 1000)
    }, 150)
  }

  function newGame() {
    setGrid(makeGrid())
    setScore(0)
    setMovesLeft(MAX_MOVES)
    setGameOver(false)
    setSelected(null)
    setClearing([])
    setAnimating(false)
    setSwapAnim(null)
    setLastPts(null)
  }

  const isSelected = (r, c) => selected && selected[0] === r && selected[1] === c
  const isClearing = (r, c) => clearing.some(([mr, mc]) => mr === r && mc === c)

  const CELL = Math.min(Math.floor((window.innerWidth - 32) / COLS), 52)

  function swapTransform(r, c) {
    if (!swapAnim) return undefined
    const { r1, c1, r2, c2 } = swapAnim
    if (r === r1 && c === c1) return `translate(${(c2-c1)*CELL}px,${(r2-r1)*CELL}px)`
    if (r === r2 && c === c2) return `translate(${(c1-c2)*CELL}px,${(r1-r2)*CELL}px)`
    return undefined
  }

  const movePct = movesLeft / MAX_MOVES
  const moveColor = movePct > 0.4 ? 'bg-emerald-500' : movePct > 0.2 ? 'bg-amber-500' : 'bg-red-500'

  return (
    <div className="relative h-screen flex flex-col bg-[#0f0f1a] text-white select-none">
      <div className="flex items-center gap-3 p-4 border-b border-white/10">
        <button onClick={onBack} className="text-white/60 hover:text-white text-xl px-1">←</button>
        <span className="font-bold text-lg flex-1">Match 3</span>
        <span className="text-slate-400 text-sm">{score} pts</span>
        {bestScore !== null && <span className="text-amber-400 text-xs">Best: {bestScore}</span>}
        <button onClick={newGame} className="text-xs bg-white/10 px-3 py-1 rounded-full">New</button>
      </div>

      {/* Move counter bar */}
      <div className="px-4 py-2 flex items-center gap-2 border-b border-white/10">
        <span className="text-xs text-slate-500">Moves</span>
        <div className="flex-1 h-2 bg-white/10 rounded-full overflow-hidden">
          <div className={`h-full rounded-full transition-all duration-300 ${moveColor}`}
            style={{ width: `${(movesLeft / MAX_MOVES) * 100}%` }} />
        </div>
        <span className="text-xs tabular-nums text-slate-400 w-6 text-right">{movesLeft}</span>
      </div>

      <div className="flex-1 flex items-center justify-center p-4 relative">
        {/* Score popup */}
        {lastPts && (
          <div
            key={lastPts + Date.now()}
            style={{ animation: 'floatUp 1.2s ease forwards', pointerEvents: 'none' }}
            className="absolute top-2 right-6 text-emerald-400 font-bold text-lg z-20"
          >
            +{lastPts}
          </div>
        )}

        <div className="rounded-2xl overflow-hidden border border-white/10">
          {grid.map((row, r) => (
            <div key={r} className="flex">
              {row.map((gem, c) => {
                const xform = swapTransform(r, c)
                const clr = isClearing(r, c)
                return (
                  <button
                    key={c}
                    onClick={() => tap(r, c)}
                    style={{
                      width: CELL, height: CELL, fontSize: CELL * 0.55,
                      transform: xform ?? (clr ? 'scale(0)' : isSelected(r,c) ? 'scale(1.12)' : undefined),
                      transition: xform ? 'transform 150ms ease' :
                                  clr   ? 'transform 280ms ease, opacity 280ms ease' :
                                  'transform 120ms ease',
                      opacity: clr ? 0 : 1,
                      zIndex:  xform ? 10 : 1,
                      position: 'relative',
                    }}
                    className={`flex items-center justify-center ${
                      isSelected(r, c) ? 'bg-white/30' : 'bg-slate-800/80 active:scale-90'
                    }`}
                  >
                    {gem}
                  </button>
                )
              })}
            </div>
          ))}
        </div>
      </div>

      {gameOver && (
        <div className="absolute inset-0 bg-black/70 flex items-center justify-center z-10">
          <div className="bg-slate-800 rounded-3xl p-8 text-center shadow-2xl mx-6">
            <div className="text-5xl mb-3">💎</div>
            <h2 className="text-2xl font-bold mb-1">Out of Moves!</h2>
            <p className="text-slate-400 mb-1">Score: {score}</p>
            {bestScore === score && score > 0 && <p className="text-amber-400 text-sm mb-3">New best! 🏆</p>}
            <div className="flex gap-3 mt-4">
              <button onClick={newGame} className="flex-1 bg-pink-600 py-3 rounded-xl font-bold">Play Again</button>
              <button onClick={onBack} className="flex-1 bg-white/10 py-3 rounded-xl font-bold">Menu</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
