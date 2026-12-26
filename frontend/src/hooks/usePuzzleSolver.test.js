import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { usePuzzleSolver } from './usePuzzleSolver'

// Mate sufocado: Dg8+ Txg8 Cf7#
const SMOTHERED = {
  id: 'smothered',
  fen: 'r6k/6pp/7N/8/8/1Q6/8/6K1 w - - 0 1',
  solution: ['b3g8', 'a8g8', 'h6f7'],
}

describe('usePuzzleSolver', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('exige a linha inteira e o adversario responde', () => {
    const onSolved = vi.fn()
    const { result } = renderHook(() => usePuzzleSolver(SMOTHERED, { onSolved }))

    act(() => result.current.tryMove('b3', 'g8'))
    expect(result.current.status).toBe('replying')
    expect(result.current.feedback.status).toBe('progress')
    expect(onSolved).not.toHaveBeenCalled()

    act(() => vi.advanceTimersByTime(500))
    expect(result.current.status).toBe('solving')
    expect(result.current.fen.startsWith('6rk/')).toBe(true)

    act(() => result.current.tryMove('h6', 'f7'))
    expect(result.current.status).toBe('solved')
    expect(result.current.isFinished).toBe(true)
    expect(onSolved).toHaveBeenCalledWith({ mistakes: 0, hints: 0 })
  })

  it('nao aceita um lance posterior da linha como primeiro lance', () => {
    const onMistake = vi.fn()
    const { result } = renderHook(() => usePuzzleSolver(SMOTHERED, { onMistake }))
    const before = result.current.fen
    act(() => result.current.tryMove('h6', 'f7')) // legal, mas e o 3o lance
    expect(result.current.feedback.status).toBe('wrong')
    expect(result.current.fen).toBe(before)
    expect(result.current.mistakes).toBe(1)
    expect(onMistake).toHaveBeenCalledOnce()
  })

  it('aceita um mate diferente do previsto', () => {
    const ladder = { id: 'x', fen: '7k/R7/8/8/8/8/1R6/4K3 w - - 0 1', solution: ['b2b8'] }
    const other = { id: 'y', fen: '6k1/8/6K1/8/8/8/8/Q2Q4 w - - 0 1', solution: ['d1d8'] }
    const { result, rerender } = renderHook(({ ex }) => usePuzzleSolver(ex), { initialProps: { ex: ladder } })
    act(() => result.current.tryMove('b2', 'b8'))
    expect(result.current.status).toBe('solved')
    rerender({ ex: other })
    expect(result.current.status).toBe('solving')
    act(() => result.current.tryMove('a1', 'a8'))
    expect(result.current.status).toBe('solved')
  })

  it('promocao pergunta a peca e aceita subpromocao', () => {
    const ex = { id: 'p', fen: '8/P6k/8/8/8/8/8/K7 w - - 0 1', solution: ['a7a8n'] }
    const { result } = renderHook(() => usePuzzleSolver(ex))
    act(() => result.current.tryMove('a7', 'a8'))
    expect(result.current.pendingPromotion).toEqual({ from: 'a7', to: 'a8', color: 'w' })
    act(() => result.current.choosePromotion('q'))
    expect(result.current.feedback.status).toBe('wrong')
    act(() => result.current.tryMove('a7', 'a8', 'n'))
    expect(result.current.status).toBe('solved')
  })

  it('dicas: ideia, depois a peca, depois o destino; valem so para o lance atual', () => {
    const onSolved = vi.fn()
    const { result } = renderHook(() => usePuzzleSolver(SMOTHERED, { onSolved }))
    act(() => result.current.showHint())
    expect(result.current.hintMove).toBeNull()
    act(() => result.current.showHint())
    expect(result.current.hintMove).toBe('b3')
    act(() => result.current.showHint())
    expect(result.current.hintMove).toBe('b3g8')
    act(() => result.current.tryMove('b3', 'g8'))
    act(() => vi.advanceTimersByTime(500))
    expect(result.current.hintMove).toBeNull()
    act(() => result.current.tryMove('h6', 'f7'))
    expect(onSolved).toHaveBeenCalledWith({ mistakes: 0, hints: 3 })
  })

  it('reveal reproduz a linha e nao conta como resolvido', () => {
    const onSolved = vi.fn()
    const { result } = renderHook(() => usePuzzleSolver(SMOTHERED, { onSolved }))
    act(() => result.current.reveal())
    for (let i = 0; i < 3; i++) act(() => vi.advanceTimersByTime(900))
    expect(result.current.isFinished).toBe(true)
    expect(result.current.status).toBe('revealed')
    expect(onSolved).not.toHaveBeenCalled()
  })
})
