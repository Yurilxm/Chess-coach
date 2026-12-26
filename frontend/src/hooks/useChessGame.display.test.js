import { describe, it, expect } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useChessGame } from './useChessGame'

const placement = (fen) => fen.split(' ')[0]

describe('useChessGame — displayFen', () => {
  it('desfazer pre-jogada devolve a peca', () => {
    const { result } = renderHook(() => useChessGame())
    const original = result.current.fen
    act(() => result.current.addPremove('e7', 'e5'))
    expect(placement(result.current.displayFen)).toBe('rnbqkbnr/pppp1ppp/8/4p3/8/8/PPPPPPPP/RNBQKBNR')
    expect(result.current.fen).toBe(original)
    act(() => result.current.removeLastPremove())
    expect(result.current.displayFen).toBe(original)
  })

  it('cancelar promocao devolve o peao', () => {
    const { result } = renderHook(() => useChessGame('4k3/P7/8/8/8/8/8/4K3 w - - 0 1'))
    const original = result.current.fen
    act(() => { result.current.attemptMove('a7', 'a8') })
    expect(placement(result.current.displayFen)).toBe('P3k3/8/8/8/8/8/8/4K3')
    act(() => result.current.cancelPromotion())
    expect(result.current.displayFen).toBe(original)
  })

  it('ignora lance calculado para outra posicao', () => {
    const { result } = renderHook(() => useChessGame())
    act(() => { result.current.attemptMove('e2', 'e4', { skipColorCheck: true, expectedFen: 'outra' }) })
    expect(result.current.history).toHaveLength(0)
  })

  it('loadFen informa se o FEN e valido e preserva a partida se nao for', () => {
    const { result } = renderHook(() => useChessGame())
    act(() => { result.current.attemptMove('e2', 'e4') })
    let ok
    act(() => { ok = result.current.loadFen('lixo') })
    expect(ok).toBe(false)
    expect(result.current.history).toHaveLength(1)
    act(() => { ok = result.current.loadFen('4k3/P7/8/8/8/8/8/4K3 w - - 0 1') })
    expect(ok).toBe(true)
  })
})
