import { Chess } from 'chess.js'

export const PIECE_NAMES_PT = {
  p: 'Peão',
  n: 'Cavalo',
  b: 'Bispo',
  r: 'Torre',
  q: 'Dama',
  k: 'Rei',
}

export function pieceNamePt(type) {
  return PIECE_NAMES_PT[type] || 'Peça'
}

export function describeMoveObject(move) {
  if (!move) return ''
  if (move.san === 'O-O') return 'Roque pequeno (lado do rei)'
  if (move.san === 'O-O-O') return 'Roque grande (lado da dama)'
  const pieceName = pieceNamePt(move.piece)
  let text = `${pieceName} de ${move.from} para ${move.to}`
  if (move.captured) text += `, capturando ${pieceNamePt(move.captured).toLowerCase()}`
  if (move.promotion) text += `, promovendo a ${pieceNamePt(move.promotion).toLowerCase()}`
  return text
}

export function describeUciMove(fen, uci) {
  if (!fen || !uci || uci.length < 4) return null

  const from = uci.substring(0, 2)
  const to = uci.substring(2, 4)
  const promotion = uci.length > 4 ? uci.substring(4, 5) : undefined

  try {
    const temp = new Chess(fen)
    
    let move
    if (promotion) {
      move = temp.move({ from, to, promotion })
    } else {
      move = temp.move({ from, to })
    }
    
    if (!move) return null
    
    return {
      text: describeMoveObject(move),
      from,
      to,
      piece: move.piece,
      color: move.color,
      captured: move.captured || null,
      san: move.san,
    }
  } catch {
    return null
  }
}
