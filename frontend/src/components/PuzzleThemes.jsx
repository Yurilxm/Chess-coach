import { useState } from 'react'
import { ratingOf } from '../utils/training'
import { DIFFICULTIES, PUZZLE_GROUPS, PUZZLE_TOTAL, THEMES, countPuzzles } from '../utils/puzzles'

/** Grade de temas para treinar, por dificuldade. */
const ADAPTIVE = { key: 'auto', title: 'No meu nível', min: 0, max: 9999 }

function PuzzleThemes({ training, onStart }) {
  const [difficulty, setDifficulty] = useState(ADAPTIVE)

  return (
    <section aria-labelledby="puzzle-themes" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h3 id="puzzle-themes" className="text-lg font-bold text-white">Treinar por tema</h3>
          <p className="text-sm text-slate-400">{PUZZLE_TOTAL.toLocaleString('pt-BR')} puzzles de partidas reais.</p>
        </div>
        <div role="group" aria-label="Dificuldade" className="flex gap-1 bg-slate-900/80 rounded-xl p-1 ring-1 ring-white/10">
          {[ADAPTIVE, ...DIFFICULTIES].map((d) => (
            <button
              key={d.key}
              onClick={() => setDifficulty(d)}
              aria-pressed={difficulty.key === d.key}
              className={`px-3 py-2 rounded-lg text-xs font-medium ${difficulty.key === d.key ? 'bg-violet-500 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              {d.title}
            </button>
          ))}
        </div>
      </div>

      {PUZZLE_GROUPS.map((group) => (
        <div key={group.key}>
          <h4 className="text-sm font-semibold text-slate-300 mb-2">{group.title}</h4>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
            {group.themes.map((theme) => {
              const count = countPuzzles(theme, difficulty)
              return (
                <button
                  key={theme}
                  onClick={() => onStart({ mode: 'theme', theme, difficulty: difficulty.key })}
                  disabled={count === 0}
                  className="text-left rounded-xl bg-slate-900/60 border border-white/10 hover:border-violet-500/40 hover:bg-slate-900 p-3 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <span className="block text-sm font-medium text-white">{THEMES[theme].title}</span>
                  <span className="block text-xs text-slate-500 mt-0.5">{count} puzzles{training.themes[theme] && ` · rating ${ratingOf(training, theme)}`}</span>
                </button>
              )
            })}
          </div>
        </div>
      ))}
    </section>
  )
}

export default PuzzleThemes
