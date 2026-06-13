import { useState, useEffect, useRef } from 'react'
import { sfx } from '../lib/sounds'
import { getBest, updateBest } from '../lib/scores'

const COLS = 6
const ROWS = 8

const PIECES = [
  { cells: [[0,0],[0,1],[1,0],[1,1]], color: 'bg-yellow-400', label: 'O' },
  { cells: [[0,0],[0,1],[0,2],[0,3]], color: 'bg-cyan-400',   label: 'I' },
  { cells: [[0,0],[1,0],[2,0],[2,1]], color: 'bg-orange-400', label: 'L' },
  { cells: [[0,1],[1,1],[2,1],[2,0]], color: 'bg-blue-400',   label: 'J' },
  { cells: [[0,1],[0,2],[1,0],[1,1]], color: 'bg-green-400',  label: 'S' },
  { cells: [[0,0],[0,1],[1,1],[1,2]], color: 'bg-red-400',    label: 'Z' },
  { cells: [[0,1],[1,0],[1,1],[1,2]], color: 'bg-purple-400', label: 'T' },
]

function makeEmpty() {
  return Array(ROWS).fill(null).map(() => Array(COLS).fill(null))
}

function randomPiece() {
  return PIECES[Math.floor(Math.random() * PIECES.length)]
}

function canPlace(grid, piece, pr, pc) {
  return piece.cells.every(([dr, dc]) => {
    const r = pr + dr, c = pc + dc
    return r >= 0 && r < ROWS && c >= 0 && c < COLS && !grid[r][c]
  })
}

function place(grid, piece, pr, pc) {
  const next = grid.map(row => [...row])
  piece.cells.forEach(([dr, dc]) => { next[pr + dr][pc + dc] = piece.color })
  return next
}

function clearLines(grid) {
  const kept = grid.filter(row => row.some(c => !c))
  const cleared = ROWS - kept.length
  const empty = Array(cleared).fill(null).map(() => Array(COLS).fill(null))
  return { grid: [...empty, ...kept], cleared }
}

function rotate(cells) {
  const maxR = Math.max(...cells.map(([r]) => r))
  return cells.map(([r, c]) => [c, maxR - r])
}

function normalize(cells) {
  const minR = Math.min(...cells.map(([r]) => r))
  const minC = Math.min(...cells.map(([, c]) => c))
  return cells.map(([r, c]) => [r - minR, c - minC])
}

export default function Spatial({ onBack }) {
  const [grid, setGrid] = useState(makeEmpty)
  const [current, setCurrent] = useState(randomPiece)
  const [nextPiece, setNextPiece] = useState(randomPiece)
  const [pos, setPos] = useState({ r: 0, c: 1 })
  const [score, setScore] = useState(0)
  const [gameOver, setGameOver] = useState(false)
  const [flashRows, setFlashRows] = useState([])
  const [bestScore, setBestScore] = useState(() => getBest('spatial_best_score'))

  // Keep a ref to latest game state so auto-fall interval never reads stale closures
  const stateRef = useRef({})
  useEffect(() => {
    stateRef.current = { grid, current, pos, flashRows, gameOver, score, nextPiece }
  })

  function tryMove(dr, dc) {
    if (gameOver) return
    const { r, c } = pos
    if (canPlace(grid, current, r + dr, c + dc)) {
      setPos({ r: r + dr, c: c + dc })
      sfx.tap()
    }
  }

  function tryRotate() {
    if (gameOver) return
    const rotated = { ...current, cells: normalize(rotate(current.cells)) }
    if (canPlace(grid, rotated, pos.r, pos.c)) {
      setCurrent(rotated)
      sfx.tap()
    }
  }

  function lockPieceWith(placed, curScore, curNext) {
    const fullRowIndices = placed.reduce((acc, row, ri) =>
      row.every(c => c !== null) ? [...acc, ri] : acc, [])

    const finish = () => {
      const { grid: cleared, cleared: lines } = clearLines(placed)
      const newScore = curScore + lines * 100 + 10
      setScore(newScore)
      if (updateBest('spatial_best_score', newScore, true)) setBestScore(newScore)
      const next = randomPiece()
      if (!canPlace(cleared, next, 0, 1)) {
        setGrid(cleared); setGameOver(true)
        sfx.wrong()
        navigator.vibrate?.([100, 50, 100])
      } else {
        setGrid(cleared)
        setCurrent(curNext)
        setNextPiece(next)
        setPos({ r: 0, c: 1 })
        if (lines > 0) { sfx.rowClear(); navigator.vibrate?.([30, 20, 60]) }
      }
    }

    if (fullRowIndices.length > 0) {
      setGrid(placed)
      setFlashRows(fullRowIndices)
      sfx.clear()
      setTimeout(() => { setFlashRows([]); finish() }, 220)
    } else {
      sfx.drop()
      navigator.vibrate?.(10)
      finish()
    }
  }

  // Auto-fall using stateRef to avoid stale closures
  useEffect(() => {
    if (gameOver) return
    const interval = Math.max(200, 900 - Math.floor(score / 300) * 80)
    const id = setInterval(() => {
      const { grid, current, pos, flashRows, gameOver: over, score: s, nextPiece: np } = stateRef.current
      if (over || flashRows.length > 0) return
      const { r, c } = pos
      if (!canPlace(grid, current, r + 1, c)) {
        lockPieceWith(place(grid, current, r, c), s, np)
      } else {
        setPos({ r: r + 1, c })
      }
    }, interval)
    return () => clearInterval(id)
  }, [score, gameOver])

  function drop() {
    if (gameOver || flashRows.length > 0) return
    const { r, c } = pos
    if (!canPlace(grid, current, r + 1, c)) {
      lockPieceWith(place(grid, current, r, c), score, nextPiece)
    } else {
      setPos({ r: r + 1, c })
    }
  }

  function hardDrop() {
    if (gameOver || flashRows.length > 0) return
    let { r, c } = pos
    while (canPlace(grid, current, r + 1, c)) r++
    lockPieceWith(place(grid, current, r, c), score, nextPiece)
  }

  function reset() {
    const first = randomPiece()
    const second = randomPiece()
    setGrid(makeEmpty())
    setCurrent(first)
    setNextPiece(second)
    setPos({ r: 0, c: 1 })
    setScore(0)
    setGameOver(false)
    setFlashRows([])
  }

  const level = Math.floor(score / 300) + 1

  // Build display grid with ghost + current piece
  const display = grid.map(row => [...row])
  let ghostR = pos.r
  while (canPlace(grid, current, ghostR + 1, pos.c)) ghostR++
  if (ghostR !== pos.r) {
    current.cells.forEach(([dr, dc]) => {
      const r = ghostR + dr, c = pos.c + dc
      if (r >= 0 && r < ROWS && c >= 0 && c < COLS && !display[r][c]) display[r][c] = 'ghost'
    })
  }
  current.cells.forEach(([dr, dc]) => {
    const r = pos.r + dr, c = pos.c + dc
    if (r >= 0 && r < ROWS && c >= 0 && c < COLS) display[r][c] = current.color
  })

  const CELL = Math.min(Math.floor((window.innerWidth - 32) / COLS), 52)

  return (
    <div className="relative h-screen flex flex-col bg-[#0f0f1a] text-white select-none">
      <div className="flex items-center gap-3 p-4 border-b border-white/10">
        <button onClick={onBack} className="text-white/60 hover:text-white text-xl px-1">←</button>
        <span className="font-bold text-lg flex-1">Block Fit</span>
        <span className="text-slate-400 text-sm">Lv {level} · {score}</span>
        {bestScore !== null && <span className="text-amber-400 text-xs">Best: {bestScore}</span>}
        <button onClick={reset} className="text-xs bg-white/10 px-3 py-1 rounded-full">New</button>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center gap-3 p-3">
        {/* Board */}
        <div className="border border-white/20 rounded-lg overflow-hidden">
          {display.map((row, r) => (
            <div key={r} className="flex">
              {row.map((cell, c) => (
                <div
                  key={c}
                  style={{
                    width: CELL, height: CELL,
                    animation: flashRows.includes(r) ? 'rowFlash 220ms ease forwards' : undefined,
                  }}
                  className={`border border-white/5 ${
                    cell === 'ghost' ? 'bg-white/10' :
                    cell ? cell : 'bg-slate-900'
                  }`}
                />
              ))}
            </div>
          ))}
        </div>

        {/* Next piece + controls */}
        <div className="flex items-start gap-4">
          {/* Controls */}
          <div className="grid grid-cols-3 gap-2 w-40">
            <div />
            <button onPointerDown={tryRotate} className="bg-slate-700 active:bg-slate-600 rounded-xl py-3 text-lg font-bold">↺</button>
            <div />
            <button onPointerDown={() => tryMove(0, -1)} className="bg-slate-700 active:bg-slate-600 rounded-xl py-3 text-lg font-bold">◀</button>
            <button onPointerDown={drop} className="bg-slate-700 active:bg-slate-600 rounded-xl py-3 text-lg font-bold">▼</button>
            <button onPointerDown={() => tryMove(0, 1)} className="bg-slate-700 active:bg-slate-600 rounded-xl py-3 text-lg font-bold">▶</button>
            <div />
            <button onPointerDown={hardDrop} className="bg-orange-600 active:bg-orange-500 rounded-xl py-3 text-xs font-bold">Drop</button>
            <div />
          </div>

          {/* Next piece preview */}
          <div className="flex flex-col items-center gap-1">
            <span className="text-xs text-slate-500 uppercase tracking-wider">Next</span>
            <div className="border border-white/20 rounded-lg p-1 bg-slate-900">
              {Array.from({ length: 4 }, (_, r) => (
                <div key={r} className="flex">
                  {Array.from({ length: 4 }, (_, c) => {
                    const filled = nextPiece.cells.some(([dr, dc]) => dr === r && dc === c)
                    return (
                      <div key={c} style={{ width: 16, height: 16 }}
                        className={`rounded-sm ${filled ? nextPiece.color : 'bg-transparent'}`} />
                    )
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {gameOver && (
        <div className="absolute inset-0 bg-black/70 flex items-center justify-center z-10">
          <div className="bg-slate-800 rounded-3xl p-8 text-center shadow-2xl mx-6">
            <div className="text-5xl mb-3">💥</div>
            <h2 className="text-2xl font-bold mb-1">Game Over</h2>
            <p className="text-slate-400 mb-1">Score: {score}</p>
            {bestScore === score && <p className="text-amber-400 text-sm mb-3">New best! 🏆</p>}
            <div className="flex gap-3 mt-4">
              <button onClick={reset} className="flex-1 bg-orange-600 py-3 rounded-xl font-bold">Play Again</button>
              <button onClick={onBack} className="flex-1 bg-white/10 py-3 rounded-xl font-bold">Menu</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
