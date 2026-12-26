import { describe, it, expect } from 'vitest'
import { Chess } from 'chess.js'
import index from '../data/puzzles/index.json'
import { PUZZLE_GROUPS, THEMES, countPuzzles, loadTheme, DIFFICULTIES } from './puzzles'

const themes = Object.keys(index.themes)

describe('catalogo de puzzles', () => {
  it('todo tema tem texto e aparece em exatamente um grupo', () => {
    const grouped = PUZZLE_GROUPS.flatMap((g) => g.themes)
    expect([...grouped].sort()).toEqual([...themes].sort())
    expect(Object.keys(THEMES).sort()).toEqual([...themes].sort())
  })

  it('as dificuldades somam o total do tema', () => {
    for (const theme of themes) {
      const sum = DIFFICULTIES.reduce((n, d) => n + countPuzzles(theme, d), 0)
      expect(sum).toBe(index.themes[theme].count)
    }
  })

  it('nenhum puzzle se repete entre temas', async () => {
    const all = (await Promise.all(themes.map(loadTheme))).flat()
    expect(all).toHaveLength(index.total)
    expect(new Set(all.map((p) => p.id)).size).toBe(all.length)
  })

  it.each(themes)('%s: solucoes legais, terminando no lance do jogador', async (theme) => {
    for (const puzzle of await loadTheme(theme)) {
      const chess = new Chess(puzzle.fen)
      for (const uci of [...puzzle.setup, ...puzzle.solution]) {
        chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] })
      }
      expect(puzzle.solution.length % 2).toBe(1)
      expect(puzzle.themes).toContain(theme)
      if (theme.startsWith('mateIn')) expect(chess.isCheckmate()).toBe(true)
    }
  }, 30000)
})
