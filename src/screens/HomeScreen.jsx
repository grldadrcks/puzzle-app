import { getBest } from '../lib/scores'

const GAMES = [
  { id: 'sliding', label: 'Sliding Tiles', icon: '🔲', desc: 'Slide tiles into order', color: 'from-violet-600 to-purple-800' },
  { id: 'word',    label: 'Word Puzzle',   icon: '🔤', desc: 'Unscramble the word',   color: 'from-blue-600 to-cyan-800' },
  { id: 'logic',   label: 'Logic Grid',    icon: '🧩', desc: 'Solve the nonogram',    color: 'from-emerald-600 to-teal-800' },
  { id: 'spatial', label: 'Block Fit',     icon: '🟦', desc: 'Fill the grid',          color: 'from-orange-500 to-red-700' },
  { id: 'match3',  label: 'Match 3',       icon: '💎', desc: 'Match gems to score',    color: 'from-pink-500 to-rose-700' },
]

function fmtTime(s) {
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m${s % 60}s`
}

function gameBest(id) {
  switch (id) {
    case 'sliding': {
      const b = getBest('sliding_best_4')
      return b !== null ? `Best 4×4: ${fmtTime(b)}` : null
    }
    case 'word': {
      const b = getBest('word_best_streak')
      return b !== null ? `Best streak: ${b}` : null
    }
    case 'logic': {
      const b = getBest('logic_best_errors')
      return b !== null ? `Best: ${b} error${b === 1 ? '' : 's'}` : null
    }
    case 'spatial': {
      const b = getBest('spatial_best_score')
      return b !== null ? `Best: ${b} pts` : null
    }
    case 'match3': {
      const b = getBest('match3_best_score')
      return b !== null ? `Best: ${b} pts` : null
    }
    default: return null
  }
}

export default function HomeScreen({ onPlay }) {
  return (
    <div className="h-screen flex flex-col bg-[#0f0f1a] overflow-hidden">
      <div className="flex-shrink-0 pt-10 pb-4 text-center">
        <h1 className="text-3xl font-bold tracking-tight text-white">Puzzle Games</h1>
        <p className="text-slate-400 text-sm mt-1">Pick a challenge</p>
      </div>
      <div className="flex-1 overflow-y-auto px-4 pb-8">
        <div className="flex flex-col gap-3 max-w-sm mx-auto">
          {GAMES.map(g => {
            const best = gameBest(g.id)
            return (
              <button
                key={g.id}
                onClick={() => onPlay(g.id)}
                className={`bg-gradient-to-r ${g.color} rounded-2xl p-4 flex items-center gap-4 text-left active:scale-95 transition-transform`}
              >
                <span className="text-4xl">{g.icon}</span>
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-white text-lg leading-tight">{g.label}</div>
                  <div className="text-white/70 text-sm">{g.desc}</div>
                  {best && <div className="text-white/50 text-xs mt-0.5">{best}</div>}
                </div>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
