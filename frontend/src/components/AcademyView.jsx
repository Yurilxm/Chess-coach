import { useMemo, useState } from 'react'
import { BookOpen, CheckCircle2, ChevronDown, Circle, Flame, GraduationCap, Play, RotateCcw, Search, Sparkles, Target } from 'lucide-react'
import { useAcademy } from '../hooks/useAcademy'
import { useAcademyProgress } from '../hooks/useAcademyProgress'
import { useTraining } from '../hooks/useTraining'
import { LEARNING_PATH } from '../data/learningPath'
import { THEMES } from '../utils/puzzles'
import { dueReviews, solvedCount, streak } from '../utils/training'
import PuzzleThemes from './PuzzleThemes'
import PuzzleTrainer from './PuzzleTrainer'

// Busca sem diferenciar acentos nem maiusculas
const normalize = (text) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

function StepRow({ step, onOpen }) {
  const Icon = step.done ? CheckCircle2 : step.theme ? Target : Circle
  return (
    <button onClick={() => onOpen(step)} className="w-full text-left rounded-xl hover:bg-white/5 px-3 py-2.5 flex items-center gap-3">
      <Icon className={`w-5 h-5 flex-shrink-0 ${step.done ? 'text-emerald-400' : 'text-slate-500'}`} aria-label={step.done ? 'Concluído' : 'Pendente'} />
      <span className="flex-1 min-w-0">
        <span className="block text-sm font-medium text-white">{step.title}</span>
        <span className="block text-xs text-slate-400">{step.detail}</span>
      </span>
    </button>
  )
}

function AcademyView({ onOpenLesson }) {
  const { lessons } = useAcademy()
  const progress = useAcademyProgress()
  const training = useTraining()
  const [session, setSession] = useState(null)
  const [search, setSearch] = useState('')
  const [openStage, setOpenStage] = useState(null)

  const stages = useMemo(() => {
    const byId = new Map(lessons.map((l) => [l.id, l]))
    return LEARNING_PATH.map((stage) => {
      const steps = stage.steps.map((step) => {
        if (step.lesson) {
          const lesson = byId.get(step.lesson)
          return { key: step.lesson, lesson, title: lesson.title, detail: lesson.objective, done: Boolean(progress.getLessonProgress(lesson.id)?.completed) }
        }
        const solved = Math.min(solvedCount(training.state, step.theme), step.goal)
        return { key: step.theme, theme: step.theme, title: `Treino: ${THEMES[step.theme].title}`, detail: `${solved} de ${step.goal} puzzles resolvidos`, done: solved >= step.goal }
      })
      return { title: stage.title, steps, done: steps.filter((s) => s.done).length }
    })
  }, [lessons, progress, training.state])

  function openStep(step) {
    if (step.lesson) onOpenLesson(step.lesson)
    else setSession({ mode: 'theme', theme: step.theme, difficulty: 'auto' })
  }

  if (session) return <PuzzleTrainer session={session} training={training} onBack={() => setSession(null)} />

  const currentStage = stages.find((s) => s.done < s.steps.length)
  const nextStep = currentStage?.steps.find((s) => !s.done)
  const expanded = openStage ?? currentStage?.title
  const dueCount = dueReviews(training.state).length
  const days = streak(training.state)
  const query = normalize(search.trim())
  const results = query ? stages.flatMap((s) => s.steps).filter((s) => normalize(`${s.title} ${s.detail}`).includes(query)) : []

  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl sm:text-3xl font-bold text-white flex items-center gap-2">
          <GraduationCap className="w-8 h-8 text-violet-400" aria-hidden="true" /> Academia
        </h2>
        {days > 0 && (
          <p className="text-sm text-amber-300 flex items-center gap-1.5">
            <Flame className="w-4 h-4" aria-hidden="true" /> {days} {days === 1 ? 'dia' : 'dias'} de estudo
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {nextStep && (
          <button onClick={() => openStep(nextStep)} className="text-left rounded-2xl bg-violet-500 hover:bg-violet-400 text-white p-4 flex items-start gap-3">
            <Play className="w-5 h-5 mt-0.5 flex-shrink-0" aria-hidden="true" />
            <span><span className="block font-semibold">Continuar trilha</span><span className="block text-sm text-white/80">{nextStep.title}</span></span>
          </button>
        )}
        <button onClick={() => setSession({ mode: 'mixed' })} className="text-left rounded-2xl bg-slate-900/60 border border-white/10 hover:border-violet-500/40 p-4 flex items-start gap-3">
          <Sparkles className="w-5 h-5 mt-0.5 flex-shrink-0 text-cyan-300" aria-hidden="true" />
          <span><span className="block font-semibold text-white">Treino recomendado</span><span className="block text-sm text-slate-400">Temas misturados, com mais do que você erra</span></span>
        </button>
        <button onClick={() => setSession({ mode: 'review' })} disabled={dueCount === 0} className="text-left rounded-2xl bg-slate-900/60 border border-white/10 hover:border-violet-500/40 p-4 flex items-start gap-3 disabled:opacity-60 disabled:cursor-not-allowed">
          <RotateCcw className="w-5 h-5 mt-0.5 flex-shrink-0 text-amber-300" aria-hidden="true" />
          <span><span className="block font-semibold text-white">Revisar meus erros</span><span className="block text-sm text-slate-400">{dueCount ? `${dueCount} para hoje` : 'Nada para hoje'}</span></span>
        </button>
      </div>

      <label className="relative block">
        <span className="sr-only">Buscar lição ou tema</span>
        <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
        <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar lição ou tema" className="w-full rounded-xl bg-slate-900/60 border border-white/10 focus:border-violet-500/50 outline-none pl-9 pr-3 py-2.5 text-base sm:text-sm text-white placeholder:text-slate-500" />
      </label>

      {query ? (
        <div className="rounded-2xl bg-slate-900/60 border border-white/10 p-2">
          {results.length === 0 && <p className="text-sm text-slate-400 p-3">Nada encontrado para "{search}".</p>}
          {results.map((step) => <StepRow key={step.key} step={step} onOpen={openStep} />)}
        </div>
      ) : (
        <section aria-labelledby="trilha" className="flex flex-col gap-2">
          <h3 id="trilha" className="text-lg font-bold text-white">Trilha de estudo</h3>
          {stages.map((stage, i) => {
            const isOpen = expanded === stage.title
            return (
              <div key={stage.title} className="rounded-2xl bg-slate-900/60 border border-white/10 overflow-hidden">
                <button onClick={() => setOpenStage(isOpen ? '' : stage.title)} aria-expanded={isOpen} className="w-full text-left p-4 flex items-center gap-3 hover:bg-white/5">
                  <BookOpen className="w-5 h-5 text-violet-300 flex-shrink-0" aria-hidden="true" />
                  <span className="flex-1">
                    <span className="block font-semibold text-white">{i + 1}. {stage.title}</span>
                    <span className="block h-1.5 rounded-full bg-white/10 mt-2 overflow-hidden"><span className="block h-full bg-emerald-400" style={{ width: `${(stage.done / stage.steps.length) * 100}%` }} /></span>
                  </span>
                  <span className="text-xs text-slate-400">{stage.done}/{stage.steps.length}</span>
                  <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
                </button>
                {isOpen && <div className="px-2 pb-2">{stage.steps.map((step) => <StepRow key={step.key} step={step} onOpen={openStep} />)}</div>}
              </div>
            )
          })}
        </section>
      )}

      <PuzzleThemes training={training.state} onStart={setSession} />
    </div>
  )
}

export default AcademyView
