import { describe, it, expect, vi, afterEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useBotPlayer } from './useBotPlayer'

const MOVE = { from_square: 'e2', to_square: 'e4', promotion: null }

describe('useBotPlayer', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks() })

  it('devolve o lance', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => MOVE }))
    const { result } = renderHook(() => useBotPlayer())
    let move
    await act(async () => { move = await result.current.requestMove('fen') })
    expect(move).toEqual(MOVE)
    expect(result.current.thinking).toBe(false)
  })

  it('cancel descarta a resposta que chega depois', async () => {
    let resolver
    vi.stubGlobal('fetch', vi.fn(() => new Promise((r) => { resolver = r })))
    const { result } = renderHook(() => useBotPlayer())
    let pending
    act(() => { pending = result.current.requestMove('fen') })
    expect(result.current.thinking).toBe(true)
    act(() => result.current.cancel())
    expect(result.current.thinking).toBe(false)
    let move
    await act(async () => {
      resolver({ ok: true, json: async () => MOVE })
      move = await pending
    })
    expect(move).toBeNull()
    expect(result.current.error).toBeNull()
  })

  it.each([
    ['rede fora', () => Promise.reject(new TypeError('offline'))],
    ['resposta sem lance', () => Promise.resolve({ ok: true, json: async () => ({ from_square: '', to_square: '' }) })],
  ])('expoe erro: %s', async (_, impl) => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.stubGlobal('fetch', vi.fn(impl))
    const { result } = renderHook(() => useBotPlayer())
    await act(async () => { await result.current.requestMove('fen') })
    expect(result.current.error).toBeTruthy()
    act(() => result.current.clearError())
    expect(result.current.error).toBeNull()
  })
})
