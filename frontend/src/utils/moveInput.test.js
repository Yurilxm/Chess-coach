import { describe, it, expect } from 'vitest'
import { parseMoveInput, sanToPt } from './moveInput'
import { START_FEN } from './chessHelpers'

const uci = (m) => m && m.from + m.to

describe('parseMoveInput', () => {
  it.each([
    ['e4', 'e2e4'], ['Cf3', 'g1f3'], ['e2e4', 'e2e4'], ['g1-f3', 'g1f3'],
  ])('%s', (text, expected) => {
    expect(uci(parseMoveInput(START_FEN, text))).toBe(expected)
  })
  it('entende roque, Rei (R) e Torre (T)', () => {
    const fen = '4k3/8/8/8/8/8/8/4K2R w K - 0 1'
    expect(uci(parseMoveInput(fen, '0-0'))).toBe('e1g1')
    expect(uci(parseMoveInput(fen, 'Re2'))).toBe('e1e2')
    expect(uci(parseMoveInput(fen, 'Th8+'))).toBe('h1h8')
  })
  it('rejeita lance ilegal ou texto solto', () => {
    expect(parseMoveInput(START_FEN, 'e5')).toBeNull()
    expect(parseMoveInput(START_FEN, 'oi')).toBeNull()
    expect(parseMoveInput(START_FEN, ' ')).toBeNull()
  })
})

describe('sanToPt', () => {
  it.each([
    ['Nf3', 'Cf3'], ['Rxd7', 'Txd7'], ['Kf1', 'Rf1'], ['Qxf7#', 'Dxf7#'],
    ['exd8=Q+', 'exd8=D+'], ['O-O', 'O-O'], ['bxc3', 'bxc3'],
  ])('%s -> %s', (en, pt) => expect(sanToPt(en)).toBe(pt))
})
