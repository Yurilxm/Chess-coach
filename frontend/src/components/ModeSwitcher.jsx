import { BookOpen, PenLine, Bot, History, GraduationCap } from 'lucide-react'

const MODES = [
  { key: 'game', label: 'Jogar', icon: BookOpen, active: 'from-emerald-500 to-emerald-600 shadow-emerald-500/20' },
  { key: 'bot', label: 'vs Bot', icon: Bot, active: 'from-cyan-500 to-cyan-600 shadow-cyan-500/20' },
  { key: 'academy', label: 'Academia', icon: GraduationCap, active: 'from-violet-500 to-violet-600 shadow-violet-500/20' },
  { key: 'editor', label: 'Editor', icon: PenLine, active: 'from-violet-500 to-violet-600 shadow-violet-500/20' },
  { key: 'history', label: 'Histórico', icon: History, active: 'from-amber-500 to-amber-600 shadow-amber-500/20' },
]

function ModeSwitcher({ mode, onChange }) {
  return (
    <nav aria-label="Modos" className="grid grid-cols-5 md:flex md:items-center gap-1 w-full md:w-auto bg-slate-900/80 rounded-xl p-1 ring-1 ring-white/10">
      {MODES.map((m) => {
        const Icon = m.icon
        const isActive = mode === m.key
        return (
          <button
            key={m.key}
            onClick={() => onChange(m.key)}
            aria-current={isActive ? 'page' : undefined}
            className={`flex flex-col md:flex-row items-center justify-center gap-1 md:gap-2 px-1 md:px-3 lg:px-4 py-2 rounded-lg text-[11px] md:text-sm font-medium transition-all duration-200 ${
              isActive
                ? `bg-gradient-to-r ${m.active} text-white shadow-md`
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Icon className="w-4 h-4" aria-hidden="true" />
            {m.label}
          </button>
        )
      })}
    </nav>
  )
}

export default ModeSwitcher
