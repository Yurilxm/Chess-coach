import { useCallback, useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, Eye, Lightbulb, Loader2 } from 'lucide-react'
import ExerciseBoard from './ExerciseBoard'
import ExerciseFeedback from './ExerciseFeedback'
import { usePuzzleSolver } from '../hooks/usePuzzleSolver'
import { DIFFICULTIES, THEMES, loadTheme } from '../utils/puzzles'

function shuffle(list) {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

function PuzzleTrainer({ theme, difficulty: difficultyKey, onBack }) {
  const difficulty = DIFFICULTIES.find((d) => d.key === difficultyKey)
  const [queue, setQueue] = useState(null)
  const [error, setError] = useState(false)
  const [index, setIndex] = useState(0)
  const [hintFor, setHintFor] = useState(null)
  const [solved, setSolved] = useState(0)

  useEffect(() => {
    let active = true
    loadTheme(theme)
      .then((all) => {
        if (active) setQueue(shuffle(all.filter((p) => p.rating >= difficulty.min && p.rating < difficulty.max)))
      })
      .catch(() => active && setError(true))
    return () => { active = false }
  }, [theme, difficulty])

  const puzzle = queue?.[index % queue.length] || null
  const handleSolved = useCallback(({ mistakes }) => { if (mistakes === 0) setSolved((n) => n + 1) }, [])
  const solver = usePuzzleSolver(puzzle, { onSolved: handleSolved })

  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <button onClick={onBack} aria-label="Voltar aos temas" className="p-2.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300">
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div className="flex-1">
          <h2 className="text-xl font-bold text-white">{THEMES[theme].title}</h2>
          <p className="text-sm text-slate-400">{difficulty.title} · {solved} resolvidos de primeira nesta sessão</p>
        </div>
      </div>

      {error && <p role="alert" className="text-sm text-rose-300">Não foi possível carregar os puzzles.</p>}
      {!puzzle && !error && <Loader2 className="w-6 h-6 text-violet-400 animate-spin mx-auto my-12" />}

      {puzzle && (
        <div className="rounded-2xl bg-slate-900/60 border border-white/10 p-3 sm:p-5 flex flex-col md:flex-row gap-4 items-start">
          <ExerciseBoard key={puzzle.id} solver={solver} boardWidth={480} />
          <div className="flex-1 flex flex-col gap-3 w-full">
            <p className="text-sm text-slate-200 font-medium">
              {solver.playerColor === 'white' ? 'Brancas' : 'Pretas'} jogam. Encontre o melhor lance.
            </p>
            <p className="text-xs text-slate-500">Rating {puzzle.rating}</p>
            <ExerciseFeedback feedback={solver.feedback} />
            {hintFor === puzzle.id && (
              <p className="rounded-xl p-3 border bg-amber-500/5 border-amber-500/20 text-sm text-amber-200">{THEMES[theme].hint}</p>
            )}
            <div className="flex flex-wrap gap-2">
              {!solver.isFinished && hintFor !== puzzle.id && (
                <button onClick={() => setHintFor(puzzle.id)} className="px-3 py-2 rounded-lg text-xs font-medium bg-amber-500/10 hover:bg-amber-500/20 text-amber-200 border border-amber-500/20 flex items-center gap-1.5">
                  <Lightbulb className="w-3.5 h-3.5" /> Dica
                </button>
              )}
              {solver.status === 'solving' && (
                <button onClick={solver.reveal} className="px-3 py-2 rounded-lg text-xs font-medium bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 flex items-center gap-1.5">
                  <Eye className="w-3.5 h-3.5" /> Ver solução
                </button>
              )}
              {solver.isFinished && (
                <button onClick={() => setIndex((i) => i + 1)} autoFocus className="px-4 py-2 rounded-lg text-sm font-semibold bg-violet-500 hover:bg-violet-400 text-white flex items-center gap-1.5">
                  Próximo <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default PuzzleTrainer
