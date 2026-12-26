import { describe, it, expect, beforeEach } from 'vitest'
import {
  REVIEW_DAYS, addReviews, dueReviews, emptyTraining, loadTraining, pickPuzzle, pickTheme,
  ratingOf, recordResult, saveTraining, scoreOf, solvedCount, streak,
} from './training'

const DAY = 86400000
const NOW = new Date(2026, 0, 10, 12).getTime()
const puzzle = (id, rating = 800, theme = 'fork') => ({ id, theme, rating, fen: 'f', setup: ['a'], solution: ['b'], themes: [theme] })

describe('training', () => {
  beforeEach(() => localStorage.clear())

  it('acertar sobe o rating, errar desce', () => {
    const up = recordResult(emptyTraining(), puzzle('a'), {}, NOW)
    const down = recordResult(emptyTraining(), puzzle('a'), { mistakes: 1 }, NOW)
    expect(ratingOf(up, 'fork')).toBe(824)
    expect(ratingOf(down, 'fork')).toBe(776)
    expect(solvedCount(up, 'fork')).toBe(1)
    expect(solvedCount(down, 'fork')).toBe(0)
  })

  it('dica do tema vale meio ponto; ver o lance vale zero', () => {
    expect(scoreOf({})).toBe(1)
    expect(scoreOf({ hints: 1 })).toBe(0.5)
    expect(scoreOf({ hints: 2 })).toBe(0)
    expect(scoreOf({ revealed: true })).toBe(0)
  })

  it('erro volta em 1, 3, 7 e 21 dias e depois sai da fila', () => {
    let now = NOW
    let state = recordResult(emptyTraining(), puzzle('a'), { mistakes: 1 }, now)
    const rating = ratingOf(state, 'fork')
    for (const days of REVIEW_DAYS) {
      expect(dueReviews(state, now + days * DAY - 1)).toHaveLength(0)
      now += days * DAY
      expect(dueReviews(state, now).map((p) => p.id)).toEqual(['a'])
      state = recordResult(state, dueReviews(state, now)[0], {}, now)
    }
    expect(state.reviews).toEqual({})
    expect(ratingOf(state, 'fork')).toBe(rating) // revisao nao mexe no rating
  })

  it('errar na revisao recomeca do primeiro intervalo', () => {
    let state = recordResult(emptyTraining(), puzzle('a'), { mistakes: 1 }, NOW)
    state = recordResult(state, puzzle('a'), {}, NOW + DAY)
    expect(state.reviews.a.stage).toBe(1)
    state = recordResult(state, puzzle('a'), { mistakes: 1 }, NOW + 4 * DAY)
    expect(state.reviews.a).toMatchObject({ stage: 0, due: NOW + 5 * DAY })
  })

  it('erros de partidas entram na fila na hora, sem duplicar', () => {
    const own = { id: 'game-1', theme: 'ownGames', fen: 'f', solution: ['b'], rating: null }
    const state = addReviews(addReviews(emptyTraining(), [own], NOW), [own], NOW + DAY)
    expect(dueReviews(state, NOW)).toHaveLength(1)
    expect(state.reviews['game-1'].due).toBe(NOW)
  })

  it('pickPuzzle prefere ineditos perto do rating', () => {
    const all = Array.from({ length: 30 }, (_, i) => puzzle(`p${i}`, 400 + i * 50))
    const picked = pickPuzzle(emptyTraining(), 'fork', all, () => 0)
    expect(picked.rating).toBe(800)
    const state = { ...emptyTraining(), seen: { fork: [picked.id] } }
    expect(pickPuzzle(state, 'fork', all, () => 0).id).not.toBe(picked.id)
    expect(pickPuzzle({ ...emptyTraining(), seen: { fork: ['x'] } }, 'fork', [puzzle('x')])).toBeTruthy()
    expect(pickPuzzle(emptyTraining(), 'fork', [])).toBeNull()
  })

  it('pickTheme da mais peso ao tema fraco', () => {
    const state = { ...emptyTraining(), themes: { fork: { rating: 1400 }, pin: { rating: 600 } } }
    let pin = 0
    for (let i = 0; i < 100; i++) if (pickTheme(state, ['fork', 'pin'], () => i / 100) === 'pin') pin++
    expect(pin).toBeGreaterThan(75)
  })

  it('conta dias seguidos', () => {
    let state = emptyTraining()
    for (const d of [3, 2, 1]) state = recordResult(state, puzzle(`d${d}`), {}, NOW - d * DAY)
    expect(streak(state, NOW)).toBe(3)
    expect(streak(state, NOW + DAY)).toBe(0)
  })

  it('salva e carrega; dado corrompido nao quebra', () => {
    const state = recordResult(emptyTraining(), puzzle('a'), {}, NOW)
    saveTraining(state)
    expect(loadTraining()).toEqual(state)
    localStorage.setItem('chess-coach:training:v1', '{ruim')
    expect(loadTraining()).toEqual(emptyTraining())
  })
})
