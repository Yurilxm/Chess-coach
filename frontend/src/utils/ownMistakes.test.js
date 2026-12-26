import { describe, it, expect } from 'vitest'
import { mistakesToPuzzles } from './ownMistakes'

const move = (move_uci, extra = {}) => ({ move_uci, category: 'good', is_player_move: false, best_move: move_uci, ...extra })

describe('mistakesToPuzzles', () => {
  const all_moves = [
    move('e2e4', { is_player_move: true }),
    move('e7e5'),
    move('d1h5', { is_player_move: true, category: 'mistake', best_move: 'g1f3' }),
    move('g8f6', { category: 'blunder', best_move: 'b8c6' }), // do adversario: fora
    move('h5e5', { is_player_move: true, category: 'inaccuracy', best_move: 'h5f3' }),
  ]

  it('so usa erros do jogador, com a posicao de antes do lance', () => {
    const puzzles = mistakesToPuzzles({ all_moves })
    expect(puzzles).toHaveLength(1)
    expect(puzzles[0]).toMatchObject({ solution: ['g1f3'], played: 'Dh5', theme: 'ownGames' })
    expect(puzzles[0].fen).toContain('pppp1ppp/8/4p3/4P3')
  })

  it('historico ilegal ou vazio nao quebra', () => {
    expect(mistakesToPuzzles({ all_moves: [move('a7a5')] })).toEqual([])
    expect(mistakesToPuzzles(null)).toEqual([])
  })
})
