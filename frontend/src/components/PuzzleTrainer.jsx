import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Eye, Lightbulb, Loader2, PartyPopper } from 'lucide-react'
import ExerciseBoard from './ExerciseBoard'
import ExerciseFeedback from './ExerciseFeedback'
import HintButton from './HintButton'
import { usePuzzleSolver } from '../hooks/usePuzzleSolver'
import { CORE_THEMES, DIFFICULTIES, THEMES, loadTheme } from '../utils/puzzles'
import { dueReviews, loadTraining, pickPuzzle, pickTheme, ratingOf } from '../utils/training'
import { explainSolution } from '../utils/explain'

const TITLES = { mixed: 'Treino recomendado', review: 'Revisar meus erros' }
const OWN_GAME_HINT = 'Veja xeques, capturas e ameaças, nessa ordem.'

/** Proximo puzzle da sessao, ou null quando a revisao acabou. */
async function nextPuzzle({ mode, theme, difficulty }) {
  const state = loadTraining()
  if (mode === 'review') return dueReviews(state)[0] || null
  const chosen = mode === 'mixed' ? pickTheme(state, CORE_THEMES) : theme
  const all = await loadTheme(chosen)
  const range = DIFFICULTIES.find((d) => d.key === difficulty)
  const pool = range ? all.filter((p) => p.rating >= range.min && p.rating < range.max) : all
  return pickPuzzle(state, chosen, pool)
}

/** session: { mode: 'theme' | 'mixed' | 'review', theme?, difficulty? } */
function PuzzleTrainer({ session, training, onBack }) {
  const [puzzle, setPuzzle] = useState(undefined) // undefined = carregando; null = acabou
  const [error, setError] = useState(false)
  const [tally, setTally] = useState({ done: 0, clean: 0 })
  const [change, setChange] = useState(null)
  const activeRef = useRef(true)
  const recordedRef = useRef(false)

  const advance = useCallback(() => {
    recordedRef.current = false
    setChange(null)
    setPuzzle(undefined)
    nextPuzzle(session)
      .then((p) => activeRef.current && setPuzzle(p))
      .catch(() => activeRef.current && setError(true))
  }, [session])

  useEffect(() => {
    activeRef.current = true
    advance()
    return () => { activeRef.current = false }
  }, [advance])

  // So o primeiro desfecho conta: acertar depois de errar nao apaga o erro.
  function finish(result) {
    if (recordedRef.current) return
    recordedRef.current = true
    const before = ratingOf(training.state, puzzle.theme)
    training.record(puzzle, result)
    if (puzzle.rating && session.mode !== 'review') setChange(ratingOf(loadTraining(), puzzle.theme) - before)
    const clean = !result.revealed && !result.mistakes && (result.hints || 0) < 2
    setTally((t) => ({ done: t.done + 1, clean: t.clean + (clean ? 1 : 0) }))
  }

  const solver = usePuzzleSolver(puzzle || null, {
    onSolved: finish,
    onMistake: () => finish({ mistakes: 1 }),
  })

  function handleReveal() {
    finish({ revealed: true })
    solver.reveal()
  }

  const isOwnGame = puzzle?.theme === 'ownGames'
  const hint = isOwnGame ? OWN_GAME_HINT : THEMES[puzzle?.theme]?.hint

  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <button onClick={onBack} aria-label="Voltar à Academia" className="p-2.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300">
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div className="flex-1">
          <h2 className="text-xl font-bold text-white">{TITLES[session.mode] || THEMES[session.theme].title}</h2>
          <p className="text-sm text-slate-400">
            {tally.clean} de {tally.done} sem erro nesta sessão
            {session.theme && ` · seu rating no tema: ${ratingOf(training.state, session.theme)}`}
          </p>
        </div>
      </div>

      {error && <p role="alert" className="text-sm text-rose-300">Não foi possível carregar os puzzles. Recarregue a página.</p>}
      {puzzle === undefined && !error && <Loader2 className="w-6 h-6 text-violet-400 animate-spin mx-auto my-12" />}
      {puzzle === null && (
        <div className="rounded-2xl bg-slate-900/60 border border-white/10 p-8 text-center flex flex-col items-center gap-3">
          <PartyPopper className="w-8 h-8 text-emerald-400" aria-hidden="true" />
          <p className="text-slate-200 font-medium">Nada para revisar agora.</p>
          <p className="text-sm text-slate-400">Os erros voltam em 1, 3, 7 e 21 dias, para fixar a ideia.</p>
          <button onClick={onBack} className="px-4 py-2 rounded-lg text-sm font-semibold bg-violet-500 hover:bg-violet-400 text-white">Voltar à Academia</button>
        </div>
      )}

      {puzzle && (
        <div className="rounded-2xl bg-slate-900/60 border border-white/10 p-3 sm:p-5 flex flex-col md:flex-row gap-4 items-start">
          <ExerciseBoard key={puzzle.id} solver={solver} boardWidth={480} />
          <div className="flex-1 flex flex-col gap-3 w-full">
            <p className="text-sm text-slate-200 font-medium">
              {solver.playerColor === 'white' ? 'Brancas' : 'Pretas'} jogam. Encontre o melhor lance.
            </p>
            <p className="text-xs text-slate-500">
              {isOwnGame ? 'Posição de uma partida sua' : `Rating ${puzzle.rating}`}
              {change !== null && (
                <span className={change >= 0 ? 'text-emerald-400' : 'text-rose-400'}> · {change >= 0 ? '+' : ''}{change} no tema</span>
              )}
            </p>

            <ExerciseFeedback feedback={solver.feedback} />
            {solver.hintLevel > 0 && !solver.isFinished && (
              <p className="rounded-xl p-3 border bg-amber-500/5 border-amber-500/20 text-sm text-amber-200 flex gap-2">
                <Lightbulb className="w-4 h-4 flex-shrink-0 mt-0.5" aria-hidden="true" />{hint}
              </p>
            )}
            {solver.isFinished && (
              <div className="rounded-xl p-3 border bg-violet-500/5 border-violet-500/20 text-sm text-slate-300 space-y-1.5">
                <p className="text-xs font-semibold text-violet-300">{isOwnGame ? 'Suas partidas' : THEMES[puzzle.theme].title}</p>
                {explainSolution(puzzle).map((line) => <p key={line}>{line}</p>)}
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              <HintButton solver={solver} />
              {solver.status === 'solving' && (
                <button onClick={handleReveal} className="px-3 py-2 rounded-lg text-xs font-medium bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 flex items-center gap-1.5">
                  <Eye className="w-3.5 h-3.5" aria-hidden="true" /> Ver solução
                </button>
              )}
              {solver.isFinished && (
                <button onClick={advance} autoFocus className="px-4 py-2 rounded-lg text-sm font-semibold bg-violet-500 hover:bg-violet-400 text-white flex items-center gap-1.5">
                  Próximo <ArrowRight className="w-4 h-4" aria-hidden="true" />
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
