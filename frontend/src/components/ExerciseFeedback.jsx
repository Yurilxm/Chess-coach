import { useEffect } from 'react'
import { CheckCircle2, Eye, ThumbsUp, XCircle } from 'lucide-react'
import { playSound } from '../utils/sounds'

const STYLES = {
  correct: { icon: CheckCircle2, box: 'bg-emerald-500/10 border-emerald-500/20', text: 'text-emerald-200', sound: 'success' },
  progress: { icon: ThumbsUp, box: 'bg-cyan-500/10 border-cyan-500/20', text: 'text-cyan-200', sound: 'move' },
  wrong: { icon: XCircle, box: 'bg-rose-500/10 border-rose-500/20', text: 'text-rose-200', sound: 'error' },
  illegal: { icon: XCircle, box: 'bg-amber-500/10 border-amber-500/20', text: 'text-amber-200', sound: 'error' },
  revealed: { icon: Eye, box: 'bg-violet-500/10 border-violet-500/20', text: 'text-violet-200' },
}

function ExerciseFeedback({ feedback, children }) {
  useEffect(() => {
    if (feedback) playSound(STYLES[feedback.status]?.sound)
  }, [feedback])

  if (!feedback) return null
  const style = STYLES[feedback.status]
  const Icon = style.icon
  return (
    <div role="status" className={`rounded-xl p-3 border flex items-start gap-2 ${style.box} ${style.text}`}>
      <Icon className="w-4 h-4 flex-shrink-0 mt-0.5" aria-hidden="true" />
      <div className="text-sm leading-relaxed space-y-1">
        <p>{feedback.message}</p>
        {feedback.detail && <p className="opacity-80">{feedback.detail}</p>}
        {children}
      </div>
    </div>
  )
}

export default ExerciseFeedback
