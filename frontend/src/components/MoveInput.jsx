import { useState } from 'react'
import { parseMoveInput } from '../utils/moveInput'

/** Alternativa ao mouse: digita o lance e aperta Enter. */
function MoveInput({ fen, onMove, disabled = false }) {
  const [text, setText] = useState('')
  const [invalid, setInvalid] = useState(false)

  function handleSubmit(e) {
    e.preventDefault()
    const move = parseMoveInput(fen, text)
    if (!move) {
      setInvalid(true)
      return
    }
    setText('')
    setInvalid(false)
    onMove(move.from, move.to)
  }

  return (
    <form onSubmit={handleSubmit} className="w-full flex flex-wrap items-center gap-2">
      <input
        type="text"
        name="lance"
        autoComplete="off"
        aria-label="Digitar lance"
        aria-invalid={invalid}
        value={text}
        disabled={disabled}
        onChange={(e) => { setText(e.target.value); setInvalid(false) }}
        placeholder="Digitar lance (ex.: e4, Cf3, 0-0)"
        className="flex-1 min-w-0 bg-slate-950/60 rounded-xl px-4 py-2 text-sm text-white placeholder-slate-500 outline-none focus:ring-2 focus:ring-emerald-500/50 border border-white/10 disabled:opacity-40"
      />
      <button
        type="submit"
        disabled={disabled || !text.trim()}
        className="px-4 py-2 rounded-xl text-sm font-medium bg-white/10 hover:bg-white/20 text-white disabled:opacity-30 disabled:cursor-not-allowed"
      >
        Jogar
      </button>
      {invalid && <p role="alert" className="w-full text-xs text-rose-300">Lance inválido nesta posição.</p>}
    </form>
  )
}

export default MoveInput
