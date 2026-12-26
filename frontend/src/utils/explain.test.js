import { describe, it, expect } from 'vitest'
import { explainMistake, explainSolution, lineToText } from './explain'

describe('explicacoes', () => {
  it('escreve a linha numerada em portugues', () => {
    expect(lineToText('r6k/6pp/7N/8/8/1Q6/8/6K1 w - - 0 1', ['b3g8', 'a8g8', 'h6f7'])).toBe('1. Dg8+ Txg8 2. Cf7#')
    expect(lineToText('6k1/pp1q1p2/2p4p/3p1rp1/6Q1/1PP5/1P1B2PP/R5K1 b - - 1 28', ['f5f1', 'a1f1', 'd7g4']))
      .toBe('28... Tf1+ 29. Txf1 Dxg4')
  })

  it('garfo diz quais pecas foram atacadas e o saldo', () => {
    const text = explainSolution({
      fen: 'q3k3/8/8/1N6/8/8/8/4K3 w - - 0 1', theme: 'fork', themes: ['fork'], solution: ['b5c7', 'e8d7', 'c7a8'],
    }).join(' ')
    expect(text).toContain('Cc7+ ataca a dama em a8 e o rei em e8')
    expect(text).toContain('+9 pontos')
  })

  it('refuta mate em 1, peca entregue e afogamento', () => {
    expect(explainMistake('4r1k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', 'd1a1')).toBeNull()
    expect(explainMistake('4r1k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', 'd1d7')).toContain('dá mate com Te1#')
    expect(explainMistake('4k3/8/2p5/8/8/8/8/3QK3 w - - 0 1', 'd1d5')).toContain('ganha uma dama')
    expect(explainMistake('7k/8/8/6Q1/8/8/8/4K3 w - - 0 1', 'g5g6')).toContain('afoga')
  })

  it('troca equilibrada nao e chamada de erro', () => {
    expect(explainMistake('3rk3/8/8/8/8/8/8/3RK3 w - - 0 1', 'd1d8')).toBeNull()
  })
})
