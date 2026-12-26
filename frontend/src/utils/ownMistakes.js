import { Chess } from 'chess.js'
import { sanToPt } from './moveInput'

/** Erros e blunders do jogador em uma partida revisada, como exercicios. */
export function mistakesToPuzzles(review) {
  const chess = new Chess()
  const puzzles = []
  for (const move of review?.all_moves || []) {
    const fen = chess.fen()
    try {
      const played = chess.move({ from: move.move_uci.slice(0, 2), to: move.move_uci.slice(2, 4), promotion: move.move_uci[4] })
      const isMistake = move.is_player_move && ['mistake', 'blunder'].includes(move.category)
      if (!isMistake || !move.best_move || move.best_move === move.move_uci) continue
      new Chess(fen).move({ from: move.best_move.slice(0, 2), to: move.best_move.slice(2, 4), promotion: move.best_move[4] })
      puzzles.push({
        id: `game:${fen.split(' ').slice(0, 4).join(' ')}`,
        theme: 'ownGames',
        fen,
        solution: [move.best_move],
        rating: null,
        themes: [],
        played: sanToPt(played.san),
      })
    } catch {
      break // partida que nao comeca da posicao inicial
    }
  }
  return puzzles
}
