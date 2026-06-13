import { useState, useRef, useLayoutEffect, useEffect } from 'react'
import { sfx } from '../lib/sounds'
import { getBest, updateBest } from '../lib/scores'

const GAP = 6

function shuffle(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function isSolvable(tiles, size) {
  const flat = tiles.filter(t => t !== 0)
  let inv = 0
  for (let i = 0; i < flat.length; i++)
    for (let j = i + 1; j < flat.length; j++)
      if (flat[i] > flat[j]) inv++
  if (size % 2 === 1) return inv % 2 === 0
  const blankRowFromBottom = size - 1 - Math.floor(tiles.indexOf(0) / size)
  return (inv + blankRowFromBottom) % 2 === 1
}

function makeBoard(size) {
  const total = size * size
  let tiles
  do { tiles = shuffle([...Array(total).keys()]) } while (!isSolvable(tiles, size))
  return tiles
}

function makeSolved(size) {
  const total = size * size
  return [...Array(total).keys()].map((v, i) => (i === total - 1 ? 0 : v + 1))
}

function fmt(s) {
  if (s === null) return null
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m${s % 60}s`
}

export default function SlidingTiles({ onBack }) {
  const [size, setSize] = useState(4)
  const [tiles, setTiles] = useState(() => makeBoard(4))
  const [moves, setMoves] = useState(0)
  const [won, setWon] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [bestTime, setBestTime] = useState(() => getBest('sliding_best_4'))
  const [newBest, setNewBest] = useState(false)

  const timerRef = useRef(null)
  const startTimeRef = useRef(Date.now())
  const sizeRef = useRef(4)

  const containerRef = useRef(null)
  const [containerSize, setContainerSize] = useState(300)

  useLayoutEffect(() => {
    if (containerRef.current) setContainerSize(containerRef.current.offsetWidth)
  }, [size])

  function startTimer() {
    clearInterval(timerRef.current)
    startTimeRef.current = Date.now()
    setElapsed(0)
    timerRef.current = setInterval(
      () => setElapsed(Math.floor((Date.now() - startTimeRef.current) / 1000)),
      500
    )
  }

  useEffect(() => {
    startTimer()
    return () => clearInterval(timerRef.current)
  }, [])

  function newGame(newSize) {
    const s = newSize ?? sizeRef.current
    sizeRef.current = s
    clearInterval(timerRef.current)
    setSize(s)
    setTiles(makeBoard(s))
    setMoves(0)
    setWon(false)
    setNewBest(false)
    setBestTime(getBest(`sliding_best_${s}`))
    startTimer()
  }

  function move(idx) {
    if (won) return
    const s = sizeRef.current
    const blank = tiles.indexOf(0)
    const r = Math.floor(idx / s), c = idx % s
    const br = Math.floor(blank / s), bc = blank % s
    if (Math.abs(r - br) + Math.abs(c - bc) !== 1) return
    const next = [...tiles]
    ;[next[blank], next[idx]] = [next[idx], next[blank]]
    sfx.slide()
    navigator.vibrate?.(8)
    setTiles(next)
    setMoves(m => m + 1)
    const SOLVED = makeSolved(s)
    if (next.every((v, i) => v === SOLVED[i])) {
      clearInterval(timerRef.current)
      const finalTime = Math.floor((Date.now() - startTimeRef.current) / 1000)
      setElapsed(finalTime)
      setWon(true)
      sfx.win()
      navigator.vibrate?.([50, 50, 100])
      if (updateBest(`sliding_best_${s}`, finalTime, false)) {
        setBestTime(finalTime)
        setNewBest(true)
      }
    }
  }

  const SOLVED = makeSolved(size)
  const tileSize = (containerSize - GAP * (size - 1)) / size
  function tilePos(idx) {
    return {
      x: (idx % size) * (tileSize + GAP),
      y: Math.floor(idx / size) * (tileSize + GAP),
    }
  }
  const blankIdx = tiles.indexOf(0)

  return (
    <div className="relative h-screen flex flex-col bg-[#0f0f1a] text-white">
      <div className="flex items-center gap-3 p-4 border-b border-white/10">
        <button onClick={onBack} className="text-white/60 hover:text-white text-xl px-1">←</button>
        <span className="font-bold text-lg flex-1">Sliding Tiles</span>
        <span className="text-slate-400 text-sm tabular-nums">{fmt(elapsed) ?? '0s'}</span>
        <button onClick={() => newGame()} className="text-xs bg-white/10 px-3 py-1 rounded-full">New</button>
      </div>

      {/* Size picker + stats */}
      <div className="flex items-center gap-2 px-4 py-2 border-b border-white/10">
        {[3, 4, 5].map(s => (
          <button key={s} onClick={() => newGame(s)}
            className={`px-3 py-1 rounded-full text-sm font-bold transition-colors ${size === s ? 'bg-violet-600 text-white' : 'bg-white/10 text-slate-400'}`}>
            {s}×{s}
          </button>
        ))}
        <span className="text-slate-600 text-xs ml-auto">{moves} moves</span>
        {bestTime !== null && (
          <span className="text-amber-400 text-xs">Best: {fmt(bestTime)}</span>
        )}
      </div>

      <div className="flex-1 flex items-center justify-center p-4">
        <div style={{ width: 'min(80vw, 340px)', aspectRatio: '1' }}>
          <div ref={containerRef} style={{ width: '100%', height: '100%', position: 'relative' }}>
            {/* Blank slot */}
            {(() => {
              const { x, y } = tilePos(blankIdx)
              return (
                <div
                  style={{ position: 'absolute', width: tileSize, height: tileSize, transform: `translate(${x}px, ${y}px)` }}
                  className="rounded-xl bg-white/5 border border-white/10"
                />
              )
            })()}
            {/* Tiles — keyed by value so DOM node travels with the number */}
            {tiles.map((val, idx) => {
              if (val === 0) return null
              const { x, y } = tilePos(idx)
              const isCorrect = val === SOLVED[idx]
              return (
                <button
                  key={val}
                  onClick={() => move(idx)}
                  style={{
                    position: 'absolute', width: tileSize, height: tileSize,
                    transform: `translate(${x}px, ${y}px)`,
                    transition: 'transform 130ms cubic-bezier(0.25, 0.1, 0.25, 1)',
                    fontSize: tileSize * 0.3,
                  }}
                  className={`rounded-xl font-bold active:brightness-125 ${
                    isCorrect
                      ? 'bg-violet-600 text-white shadow-lg shadow-violet-900/50'
                      : 'bg-slate-700 text-white'
                  }`}
                >
                  {val}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {won && (
        <div className="absolute inset-0 bg-black/70 flex items-center justify-center z-10">
          <div className="bg-slate-800 rounded-3xl p-8 text-center shadow-2xl mx-6">
            <div className="text-5xl mb-3">🎉</div>
            <h2 className="text-2xl font-bold mb-1">Solved!</h2>
            <p className="text-slate-400 mb-1">{moves} moves · {fmt(elapsed)}</p>
            {newBest && <p className="text-amber-400 text-sm mb-3">New best time! 🏆</p>}
            <div className="flex gap-3 mt-4">
              <button onClick={() => newGame()} className="flex-1 bg-violet-600 py-3 rounded-xl font-bold">Play Again</button>
              <button onClick={onBack} className="flex-1 bg-white/10 py-3 rounded-xl font-bold">Menu</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
