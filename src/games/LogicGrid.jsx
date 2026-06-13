import { useState, useRef } from 'react'
import { sfx } from '../lib/sounds'
import { getBest, updateBest } from '../lib/scores'

// 0 = empty, 1 = filled, 2 = crossed (✕)

const NPUZZLES = [
  {
    label: 'Cross',
    solution: [
      [0,0,1,0,0],
      [0,0,1,0,0],
      [1,1,1,1,1],
      [0,0,1,0,0],
      [0,0,1,0,0],
    ],
  },
  {
    label: 'Diamond',
    solution: [
      [0,0,1,0,0],
      [0,1,0,1,0],
      [1,0,0,0,1],
      [0,1,0,1,0],
      [0,0,1,0,0],
    ],
  },
  {
    label: 'Square',
    solution: [
      [1,1,1,1,1],
      [1,0,0,0,1],
      [1,0,0,0,1],
      [1,0,0,0,1],
      [1,1,1,1,1],
    ],
  },
  {
    label: 'Z',
    solution: [
      [1,1,1,1,1],
      [0,0,0,1,0],
      [0,0,1,0,0],
      [0,1,0,0,0],
      [1,1,1,1,1],
    ],
  },
  {
    label: 'T',
    solution: [
      [1,1,1,1,1],
      [0,0,1,0,0],
      [0,0,1,0,0],
      [0,0,1,0,0],
      [0,0,1,0,0],
    ],
  },
  {
    label: 'Staircase',
    solution: [
      [1,0,0,0,0],
      [1,1,0,0,0],
      [1,1,1,0,0],
      [1,1,1,1,0],
      [1,1,1,1,1],
    ],
  },
  {
    label: 'L',
    solution: [
      [1,0,0,0,0],
      [1,0,0,0,0],
      [1,0,0,0,0],
      [1,0,0,0,0],
      [1,1,1,1,1],
    ],
  },
  {
    label: 'U',
    solution: [
      [1,0,0,0,1],
      [1,0,0,0,1],
      [1,0,0,0,1],
      [1,0,0,0,1],
      [1,1,1,1,1],
    ],
  },
  {
    label: 'H',
    solution: [
      [1,0,0,0,1],
      [1,0,0,0,1],
      [1,1,1,1,1],
      [1,0,0,0,1],
      [1,0,0,0,1],
    ],
  },
  {
    label: 'Ring',
    solution: [
      [1,1,1,1,1],
      [1,0,0,0,1],
      [1,0,1,0,1],
      [1,0,0,0,1],
      [1,1,1,1,1],
    ],
  },
  {
    label: 'Pyramid',
    solution: [
      [0,0,1,0,0],
      [0,0,1,0,0],
      [0,1,1,1,0],
      [0,1,1,1,0],
      [1,1,1,1,1],
    ],
  },
]

function getClues(solution) {
  const rows = solution.map(row => {
    const clues = []; let count = 0
    for (const c of row) {
      if (c) count++
      else if (count) { clues.push(count); count = 0 }
    }
    if (count) clues.push(count)
    return clues.length ? clues : [0]
  })
  const size = solution[0].length
  const cols = Array.from({ length: size }, (_, c) => {
    const clues = []; let count = 0
    for (let r = 0; r < solution.length; r++) {
      if (solution[r][c]) count++
      else if (count) { clues.push(count); count = 0 }
    }
    if (count) clues.push(count)
    return clues.length ? clues : [0]
  })
  return { rows, cols }
}

function pickPuzzle() {
  return NPUZZLES[Math.floor(Math.random() * NPUZZLES.length)]
}

export default function LogicGrid({ onBack }) {
  const [puzzle, setPuzzle] = useState(pickPuzzle)
  const [grid, setGrid] = useState(() => Array(5).fill(null).map(() => Array(5).fill(0)))
  const [won, setWon] = useState(false)
  const [errors, setErrors] = useState(0)
  const [bestErrors, setBestErrors] = useState(() => getBest('logic_best_errors'))
  const [newBest, setNewBest] = useState(false)
  const [justFilled, setJustFilled] = useState(null)
  const [errorCell, setErrorCell] = useState(null)

  const longPressRef = useRef(null)
  const wasLongRef = useRef(false)

  const { rows: rowClues, cols: colClues } = getClues(puzzle.solution)

  function fill(r, c) {
    if (won) return
    const next = grid.map(row => [...row])
    if (next[r][c] === 2) next[r][c] = 0
    else next[r][c] = next[r][c] === 1 ? 0 : 1

    if (next[r][c] === 1 && !puzzle.solution[r][c]) {
      setErrors(e => e + 1)
      setErrorCell(`${r},${c}`)
      sfx.wrong()
      navigator.vibrate?.(40)
      setTimeout(() => {
        setErrorCell(null)
        setGrid(g => { const n = g.map(row => [...row]); n[r][c] = 0; return n })
      }, 400)
      return
    }

    if (next[r][c] === 1) {
      setJustFilled(`${r},${c}`)
      sfx.fill()
      navigator.vibrate?.(8)
      setTimeout(() => setJustFilled(null), 250)
    }

    setGrid(next)

    const solved = puzzle.solution.every((row, ri) =>
      row.every((v, ci) => v === 0 || next[ri][ci] === 1)
    ) && next.every((row, ri) =>
      row.every((v, ci) => v === 0 || puzzle.solution[ri][ci] === 1)
    )
    if (solved) {
      setWon(true)
      sfx.win()
      navigator.vibrate?.([50, 50, 100])
      const finalErrors = errors + (next[r]?.[c] === 1 && !puzzle.solution[r][c] ? 1 : 0)
      if (updateBest('logic_best_errors', finalErrors, false)) {
        setBestErrors(finalErrors)
        setNewBest(true)
      }
    }
  }

  function cross(r, c) {
    if (won) return
    if (grid[r][c] === 1) return
    const next = grid.map(row => [...row])
    next[r][c] = next[r][c] === 2 ? 0 : 2
    setGrid(next)
    sfx.cross()
    navigator.vibrate?.(12)
  }

  function handlePointerDown(r, c) {
    wasLongRef.current = false
    longPressRef.current = setTimeout(() => {
      wasLongRef.current = true
      cross(r, c)
    }, 400)
  }

  function handlePointerUp() {
    clearTimeout(longPressRef.current)
  }

  function handleClick(r, c) {
    if (wasLongRef.current) { wasLongRef.current = false; return }
    fill(r, c)
  }

  function reset() {
    const p = pickPuzzle()
    setPuzzle(p)
    setGrid(Array(5).fill(null).map(() => Array(5).fill(0)))
    setWon(false)
    setErrors(0)
    setNewBest(false)
  }

  const CELL = 52

  return (
    <div className="relative h-screen flex flex-col bg-[#0f0f1a] text-white">
      <div className="flex items-center gap-3 p-4 border-b border-white/10">
        <button onClick={onBack} className="text-white/60 hover:text-white text-xl px-1">←</button>
        <span className="font-bold text-lg flex-1">Nonogram — {puzzle.label}</span>
        <span className="text-red-400 text-sm">✗ {errors}</span>
        {bestErrors !== null && <span className="text-amber-400 text-xs">Best: {bestErrors}</span>}
        <button onClick={reset} className="text-xs bg-white/10 px-3 py-1 rounded-full">New</button>
      </div>

      <p className="text-center text-slate-600 text-xs py-1">tap = fill · hold = cross</p>

      <div className="flex-1 flex items-center justify-center p-4">
        <div>
          {/* Column clues */}
          <div className="flex" style={{ marginLeft: 44 }}>
            {colClues.map((clue, c) => (
              <div key={c} style={{ width: CELL }} className="flex flex-col items-center justify-end pb-1 gap-0.5">
                {clue.map((n, i) => <span key={i} className="text-xs text-slate-300 leading-tight">{n}</span>)}
              </div>
            ))}
          </div>

          {/* Grid rows */}
          {grid.map((row, r) => (
            <div key={r} className="flex items-center">
              <div style={{ width: 44 }} className="flex justify-end pr-2 gap-1">
                {rowClues[r].map((n, i) => <span key={i} className="text-xs text-slate-300">{n}</span>)}
              </div>
              {row.map((val, c) => {
                const key = `${r},${c}`
                const isError  = errorCell === key
                const isFilled = justFilled === key
                return (
                  <button
                    key={c}
                    onPointerDown={() => handlePointerDown(r, c)}
                    onPointerUp={handlePointerUp}
                    onPointerLeave={handlePointerUp}
                    onClick={() => handleClick(r, c)}
                    style={{
                      width: CELL, height: CELL,
                      animation: isError  ? 'errorPulse 400ms ease forwards' :
                                 isFilled ? 'popIn 220ms ease forwards' : undefined,
                    }}
                    className={`border border-white/10 flex items-center justify-center active:scale-90 ${
                      isError ? 'bg-red-500' :
                      val === 1 ? 'bg-emerald-500 transition-colors' :
                      val === 2 ? 'bg-slate-800 transition-colors' :
                      'bg-slate-800 hover:bg-slate-700 transition-colors'
                    } ${c % 5 === 0 ? 'border-l-white/30' : ''} ${r % 5 === 0 ? 'border-t-white/30' : ''}`}
                  >
                    {val === 2 && <span className="text-slate-500 text-sm select-none">✕</span>}
                  </button>
                )
              })}
            </div>
          ))}
        </div>
      </div>

      {won && (
        <div className="absolute inset-0 bg-black/70 flex items-center justify-center z-10">
          <div className="bg-slate-800 rounded-3xl p-8 text-center shadow-2xl mx-6">
            <div className="text-5xl mb-3">🧩</div>
            <h2 className="text-2xl font-bold mb-1">Solved!</h2>
            <p className="text-slate-400 mb-1">{errors} errors</p>
            {newBest && <p className="text-amber-400 text-sm mb-3">Personal best! 🏆</p>}
            <div className="flex gap-3 mt-4">
              <button onClick={reset} className="flex-1 bg-emerald-600 py-3 rounded-xl font-bold">Next</button>
              <button onClick={onBack} className="flex-1 bg-white/10 py-3 rounded-xl font-bold">Menu</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
