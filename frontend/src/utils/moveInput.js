import { Chess } from 'chess.js'

const PT_TO_EN = { C: 'N', T: 'R', D: 'Q', R: 'K', B: 'B' }
const EN_TO_PT = { N: 'C', R: 'T', Q: 'D', K: 'R', B: 'B' }

/** Notacao em portugues: Nf3 -> Cf3, exd8=Q+ -> exd8=D+ */
export function sanToPt(san) {
  if (!san || san.startsWith('O')) return san || ''
  return san.replace(/[NRQKB]/g, (piece) => EN_TO_PT[piece])
}

/**
 * Interpreta um lance digitado: notacao em portugues (Cf3, exd5, 0-0) ou
 * coordenadas (e2e4, e7e8d). Retorna o lance do chess.js, ou null.
 */
export function parseMoveInput(fen, text) {
  const raw = text.trim()
  if (!raw) return null
  const chess = new Chess(fen)
  try {
    const coords = raw.toLowerCase().match(/^([a-h][1-8])[- ]?([a-h][1-8])([dtbcq])?$/)
    if (coords) {
      const promotion = { d: 'q', q: 'q', t: 'r', b: 'b', c: 'n' }[coords[3]] || 'q'
      return chess.move({ from: coords[1], to: coords[2], promotion })
    }
    const san = /^[0oO](-[0oO]){1,2}$/.test(raw)
      ? raw.replace(/[0o]/g, 'O')
      : raw.replace(/[CTDRB]/g, (piece) => PT_TO_EN[piece])
    return chess.move(san)
  } catch {
    return null
  }
}
