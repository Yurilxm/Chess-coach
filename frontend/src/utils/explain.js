import { Chess } from 'chess.js'
import { THEMES } from './puzzles'
import { sanToPt } from './moveInput'

const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 }
const NAMES = {
  p: ['o peão', 'um peão'], n: ['o cavalo', 'um cavalo'], b: ['o bispo', 'um bispo'],
  r: ['a torre', 'uma torre'], q: ['a dama', 'uma dama'], k: ['o rei', 'o rei'],
}

function play(chess, uci) {
  return chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] })
}

function join(items) {
  return items.length > 1 ? `${items.slice(0, -1).join(', ')} e ${items.at(-1)}` : items[0]
}

function material(chess, color) {
  let sum = 0
  for (const row of chess.board()) {
    for (const cell of row) {
      if (cell && cell.type !== 'k') sum += cell.color === color ? VALUE[cell.type] : -VALUE[cell.type]
    }
  }
  return sum
}

/** Lances em notacao numerada: "12. Cf7+ Rg8 13. Cxd8". */
export function lineToText(fen, ucis) {
  const chess = new Chess(fen)
  return ucis.map((uci, i) => {
    const number = chess.moveNumber()
    const prefix = chess.turn() === 'w' ? `${number}. ` : i === 0 ? `${number}... ` : ''
    return prefix + sanToPt(play(chess, uci).san)
  }).join(' ')
}

/** Pecas valiosas (ou soltas) atacadas pela peca que esta em `square`. */
function targetsOf(chess, square) {
  const piece = chess.get(square)
  const targets = []
  for (const row of chess.board()) {
    for (const cell of row) {
      if (!cell || cell.color === piece.color || cell.type === 'p') continue
      if (!chess.attackers(cell.square, piece.color).includes(square)) continue
      const loose = chess.attackers(cell.square, cell.color).length === 0
      if (cell.type === 'k' || loose || VALUE[cell.type] > VALUE[piece.type]) targets.push(cell)
    }
  }
  return targets
}

/** Explica a solucao com base no que acontece no tabuleiro. */
export function explainSolution(puzzle) {
  const start = new Chess(puzzle.fen)
  for (const uci of puzzle.setup || []) play(start, uci)
  const player = start.turn()
  const before = material(start, player)
  const text = [`Solução: ${lineToText(start.fen(), puzzle.solution)}`]
  if (THEMES[puzzle.theme]) text.push(THEMES[puzzle.theme].why)

  const chess = new Chess(start.fen())
  let fork = null
  puzzle.solution.forEach((uci, i) => {
    const move = play(chess, uci)
    if (i % 2 === 0 && !fork && puzzle.themes?.includes('fork')) {
      const targets = targetsOf(chess, move.to)
      if (targets.length > 1) {
        fork = `${sanToPt(move.san)} ataca ${join(targets.map((t) => `${NAMES[t.type][0]} em ${t.square}`))} ao mesmo tempo.`
      }
    }
  })
  if (fork) text.push(fork)

  if (chess.isCheckmate()) {
    if (!/^mate/.test(puzzle.theme || '')) text.push('A linha termina em xeque-mate.')
  } else {
    const gain = material(chess, player) - before
    if (gain >= 1) text.push(`Saldo da linha: +${gain} ${gain === 1 ? 'ponto' : 'pontos'} de material.`)
  }
  if (puzzle.played) text.push(`Na partida você jogou ${puzzle.played}.`)
  return text
}

/**
 * Por que o lance errado e ruim, sem engine: mate em 1 do adversario ou peca
 * entregue. Devolve null quando a refutacao nao e simples de provar.
 */
export function explainMistake(fen, uci) {
  const chess = new Chess(fen)
  const move = play(chess, uci)
  if (chess.isStalemate()) return 'Esse lance afoga o rei: a partida empata.'
  const won = (move.captured ? VALUE[move.captured] : 0) + (move.promotion ? VALUE[move.promotion] - 1 : 0)

  let best = null
  for (const reply of chess.moves({ verbose: true })) {
    if (reply.san.endsWith('#')) return `Depois de ${sanToPt(move.san)}, o adversário dá mate com ${sanToPt(reply.san)}.`
    if (!reply.captured) continue
    const after = new Chess(reply.after)
    const canRecapture = after.moves({ verbose: true }).some((m) => m.to === reply.to)
    const gain = VALUE[reply.captured] - (canRecapture ? VALUE[reply.piece] : 0) - won
    if (!best || gain > best.gain) best = { gain, reply }
  }
  if (best && best.gain >= 2) {
    return `Depois de ${sanToPt(move.san)}, o adversário joga ${sanToPt(best.reply.san)} e ganha ${NAMES[best.reply.captured][1]}.`
  }
  return null
}
