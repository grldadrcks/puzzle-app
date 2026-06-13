import { useState } from 'react'
import { sfx } from '../lib/sounds'
import { getBest, updateBest } from '../lib/scores'

const WORDS = [
  { word: 'BRIDGE', hint: 'Connects two places' },
  { word: 'PLANET', hint: 'Orbits a star' },
  { word: 'CASTLE', hint: 'Medieval fortress' },
  { word: 'FOREST', hint: 'Dense with trees' },
  { word: 'GUITAR', hint: 'Stringed instrument' },
  { word: 'MIRROR', hint: 'Reflects your image' },
  { word: 'PENCIL', hint: 'Writing tool' },
  { word: 'ROCKET', hint: 'Goes to space' },
  { word: 'SPIDER', hint: 'Eight-legged creature' },
  { word: 'WINTER', hint: 'Coldest season' },
  { word: 'ANCHOR', hint: 'Holds a ship in place' },
  { word: 'CACTUS', hint: 'Desert plant' },
  { word: 'DIAMOND', hint: 'Precious gem' },
  { word: 'ECLIPSE', hint: 'Sun blocked by moon' },
  { word: 'FEATHER', hint: 'Bird covering' },
  { word: 'LANTERN', hint: 'A portable light' },
  { word: 'MARBLE', hint: 'Small glass ball or stone' },
  { word: 'FROZEN', hint: 'Turned to ice' },
  { word: 'CANDLE', hint: 'Burns with a flame' },
  { word: 'JUNGLE', hint: 'Dense tropical growth' },
  { word: 'TROPHY', hint: 'Awarded for winning' },
  { word: 'BREEZE', hint: 'Gentle wind' },
  { word: 'VALLEY', hint: 'Low land between hills' },
  { word: 'COBALT', hint: 'A deep blue element' },
  { word: 'PILLOW', hint: 'You sleep on this' },
]

function pick() {
  const { word, hint } = WORDS[Math.floor(Math.random() * WORDS.length)]
  return { word, hint, scrambled: doShuffle(word.split('')).join('') }
}

function doShuffle(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export default function WordPuzzle({ onBack }) {
  const [puzzle, setPuzzle] = useState(pick)
  const [selected, setSelected] = useState([])
  const [used, setUsed] = useState([])
  const [result, setResult] = useState(null)
  const [score, setScore] = useState(0)
  const [streak, setStreak] = useState(0)
  const [bestStreak, setBestStreak] = useState(() => getBest('word_best_streak'))
  const [shaking, setShaking] = useState(false)
  const [lastSlot, setLastSlot] = useState(-1)
  const [animKey, setAnimKey] = useState(0)

  function next() {
    setPuzzle(pick())
    setSelected([])
    setUsed([])
    setResult(null)
    setLastSlot(-1)
  }

  function tap(i) {
    if (result || used.includes(i)) return
    const nextSel = [...selected, i]
    sfx.fill()
    navigator.vibrate?.(8)
    setSelected(nextSel)
    setLastSlot(nextSel.length - 1)
    setAnimKey(k => k + 1)
    if (nextSel.length === puzzle.word.length) {
      const attempt = nextSel.map(idx => puzzle.scrambled[idx]).join('')
      if (attempt === puzzle.word) {
        setResult('win')
        setScore(s => s + 1)
        const newStreak = streak + 1
        setStreak(newStreak)
        if (updateBest('word_best_streak', newStreak, true)) {
          setBestStreak(newStreak)
        }
        sfx.win()
        navigator.vibrate?.([50, 50, 100])
      } else {
        setShaking(true)
        sfx.wrong()
        navigator.vibrate?.([30, 20, 60])
        setTimeout(() => {
          setShaking(false)
          setResult('lose')
          setStreak(0)
          setUsed(nextSel)
          setSelected([])
          setLastSlot(-1)
        }, 380)
      }
    }
  }

  function undo() {
    if (result) return
    setSelected(s => s.slice(0, -1))
    setLastSlot(-1)
  }

  const built = selected.map(i => puzzle.scrambled[i]).join('')

  return (
    <div className="h-screen flex flex-col bg-[#0f0f1a] text-white">
      <div className="flex items-center gap-3 p-4 border-b border-white/10">
        <button onClick={onBack} className="text-white/60 hover:text-white text-xl px-1">←</button>
        <span className="font-bold text-lg flex-1">Word Puzzle</span>
        <span className="text-slate-400 text-sm">⭐ {score}</span>
        {streak > 1 && <span className="text-amber-400 text-sm">🔥 {streak}</span>}
        {bestStreak !== null && bestStreak > 1 && (
          <span className="text-slate-600 text-xs">best {bestStreak}</span>
        )}
      </div>

      <div className="flex-1 flex flex-col items-center justify-center gap-8 p-6">
        <div className="text-center">
          <p className="text-slate-400 text-sm uppercase tracking-widest mb-1">Hint</p>
          <p className="text-xl text-white font-medium">{puzzle.hint}</p>
          <p className="text-slate-500 text-sm mt-1">{puzzle.word.length} letters</p>
        </div>

        {/* Answer row — shakes on wrong */}
        <div
          className="flex gap-2"
          style={shaking ? { animation: 'shake 380ms ease' } : undefined}
        >
          {Array.from({ length: puzzle.word.length }).map((_, i) => {
            const isNew = i === lastSlot && built[i]
            return (
              <div
                key={`slot-${i}-${isNew ? animKey : 0}`}
                style={isNew ? { animation: 'popIn 200ms ease forwards' } : undefined}
                className={`w-10 h-12 flex items-center justify-center rounded-lg text-xl font-bold border-2 ${
                  result === 'win'  ? 'bg-emerald-600 border-emerald-400' :
                  shaking           ? 'bg-red-700 border-red-500' :
                  i < built.length  ? 'bg-blue-600 border-blue-400' :
                  'border-white/20 bg-white/5'
                }`}
              >
                {built[i] || ''}
              </div>
            )
          })}
        </div>

        {result === 'lose' && (
          <p className="text-slate-400 text-sm">
            Answer: <span className="text-white font-bold">{puzzle.word}</span>
          </p>
        )}

        {/* Letter tiles */}
        <div className="flex flex-wrap gap-2 justify-center max-w-xs">
          {puzzle.scrambled.split('').map((letter, i) => (
            <button
              key={i}
              onClick={() => tap(i)}
              disabled={!!result || selected.includes(i) || used.includes(i)}
              className={`w-12 h-12 rounded-xl text-lg font-bold transition-all active:scale-90 ${
                selected.includes(i) ? 'bg-blue-600 opacity-40' :
                used.includes(i)     ? 'bg-white/5 opacity-20 cursor-not-allowed' :
                'bg-slate-700 hover:bg-slate-600'
              }`}
            >
              {letter}
            </button>
          ))}
        </div>

        <div className="flex gap-3">
          {!result && selected.length > 0 && (
            <button onClick={undo} className="px-5 py-2 rounded-full bg-white/10 text-sm">Undo</button>
          )}
          {result && (
            <button
              onClick={next}
              className={`px-8 py-3 rounded-full font-bold text-white ${result === 'win' ? 'bg-emerald-600' : 'bg-blue-600'}`}
            >
              {result === 'win' ? '🎉 Next Word' : 'Try Another'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
