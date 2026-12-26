import { Lightbulb } from 'lucide-react'

const LABELS = ['Dica', 'Mostrar a peça', 'Mostrar o lance']

/** Dica em 3 niveis: ideia, peca, casa de destino. */
function HintButton({ solver }) {
  if (solver.status !== 'solving' || solver.hintLevel >= LABELS.length) return null
  return (
    <button
      onClick={solver.showHint}
      className="px-3 py-2 rounded-lg text-xs font-medium bg-amber-500/10 hover:bg-amber-500/20 text-amber-200 border border-amber-500/20 transition-all flex items-center gap-1.5"
    >
      <Lightbulb className="w-3.5 h-3.5" aria-hidden="true" />
      {LABELS[solver.hintLevel]}
    </button>
  )
}

export default HintButton
