import { useState } from 'react'
import { Brain, Volume2, VolumeX } from 'lucide-react'
import ModeSwitcher from './ModeSwitcher'
import { isMuted, setMuted, playSound } from '../utils/sounds'

function Header({ mode, onModeChange }) {
  const [muted, setMutedState] = useState(isMuted)

  function toggleSound() {
    setMuted(!muted)
    setMutedState(!muted)
    if (muted) playSound('move')
  }

  const subtitles = {
    game: 'Pratique e aprimore seu conhecimento',
    bot: 'Coloque em prática o que você aprendeu',
    editor: 'Monte posições livremente',
    history: 'Reveja suas partidas',
    academy: 'Estude com lições e exercícios',
  }

  return (
    <header className="relative z-10 border-b border-white/5 px-3 md:px-6 py-3 md:py-4 flex-shrink-0 backdrop-blur-md bg-slate-950/30">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="relative w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center shadow-lg shadow-emerald-500/30 ring-1 ring-white/20">
            <Brain className="w-5 h-5 text-white" />
            <div className="absolute inset-0 -z-10 rounded-xl bg-emerald-400/30 blur-md" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-white leading-none">Chess Coach</h1>
            <p className="text-[11px] font-medium text-slate-400 tracking-wide mt-1">
              {subtitles[mode] || subtitles.game}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <ModeSwitcher mode={mode} onChange={onModeChange} />
          <button
            onClick={toggleSound}
            aria-label={muted ? 'Ativar sons' : 'Silenciar sons'}
            aria-pressed={muted}
            className="absolute top-3 right-3 md:static p-2.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </header>
  )
}

export default Header