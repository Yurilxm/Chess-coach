// Sons sintetizados com Web Audio: sem arquivos para baixar e funciona offline.

const STORAGE_KEY = 'chess-coach:muted'

// [frequencia Hz, inicio s, duracao s]
const SOUNDS = {
  move: [[320, 0, 0.06]],
  capture: [[220, 0, 0.05], [160, 0.04, 0.08]],
  check: [[660, 0, 0.08], [880, 0.09, 0.1]],
  success: [[523, 0, 0.1], [659, 0.1, 0.1], [784, 0.2, 0.18]],
  error: [[200, 0, 0.12], [150, 0.12, 0.18]],
  end: [[523, 0, 0.15], [392, 0.16, 0.15], [262, 0.32, 0.3]],
}

let context = null

export function isMuted() {
  try {
    return localStorage.getItem(STORAGE_KEY) === '1'
  } catch {
    return false
  }
}

export function setMuted(muted) {
  try {
    localStorage.setItem(STORAGE_KEY, muted ? '1' : '0')
  } catch { /* modo privado: vale so para a sessao */ }
}

export function playSound(name) {
  const notes = SOUNDS[name]
  const AudioContextClass = globalThis.AudioContext
  if (!notes || isMuted() || !AudioContextClass) return
  try {
    context ??= new AudioContextClass()
    if (context.state === 'suspended') context.resume()
    for (const [frequency, start, duration] of notes) {
      const oscillator = context.createOscillator()
      const gain = context.createGain()
      const t0 = context.currentTime + start
      oscillator.type = 'triangle'
      oscillator.frequency.value = frequency
      gain.gain.setValueAtTime(0.18, t0)
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration)
      oscillator.connect(gain).connect(context.destination)
      oscillator.start(t0)
      oscillator.stop(t0 + duration)
    }
  } catch { /* som nunca pode quebrar o jogo */ }
}

/** Som adequado para um lance verbose do chess.js. */
export function soundForMove(move) {
  if (!move) return null
  if (move.san?.includes('#')) return 'end'
  if (move.san?.includes('+')) return 'check'
  return move.captured ? 'capture' : 'move'
}
