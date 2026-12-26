import { describe, it, expect } from 'vitest'
import { Chess } from 'chess.js'

const modules = import.meta.glob('../data/academy/*/*.json', { eager: true })
const lessons = Object.values(modules).map((m) => m.default || m).filter((l) => l?.id)

// Lanca erro se algum lance for ilegal
function play(chess, uci) {
  return chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] })
}

const RESULTS = {
  checkmate: (c) => c.isCheckmate(),
  stalemate: (c) => c.isStalemate(),
  check: (c) => c.isCheck(),
}

describe('Validacao Automatica de Conteudo da Academia', () => {
  it('carrega licoes com ids unicos', () => {
    expect(lessons.length).toBeGreaterThan(0)
    expect(new Set(lessons.map((l) => l.id)).size).toBe(lessons.length)
  })

  describe.each(lessons.map((l) => [l.id, l]))('%s', (_, lesson) => {
    it('tem metadados basicos', () => {
      expect(lesson.title).toBeTruthy()
      expect(lesson.explanation).toBeTruthy()
      expect(['beginner', 'intermediate', 'advanced']).toContain(lesson.level)
    })

    if (lesson.demo) {
      it('demonstracao so tem lances legais e termina como diz', () => {
        const chess = new Chess(lesson.demo.fen)
        for (const uci of lesson.demo.moves || []) play(chess, uci)
        if (lesson.demo.result) expect(RESULTS[lesson.demo.result](chess)).toBe(true)
      })
    }

    const exercises = lesson.exercises || []
    it('exercicios tem ids e posicoes unicos', () => {
      expect(new Set(exercises.map((e) => e.id)).size).toBe(exercises.length)
      expect(new Set(exercises.map((e) => e.fen + e.setup + (e.solution || e.expected))).size).toBe(exercises.length)
    })

    it.each(exercises.map((e) => [e.id, e]))('exercicio %s tem solucao valida', (__, ex) => {
      const start = new Chess(ex.fen)
      for (const uci of ex.setup || []) play(start, uci)

      // Exatamente um formato: linha completa OU alternativas de um lance
      expect(Boolean(ex.solution) !== Boolean(ex.expected)).toBe(true)

      if (ex.expected) {
        expect(ex.expected.length).toBeGreaterThan(0)
        for (const uci of ex.expected) play(new Chess(start.fen()), uci)
      } else {
        expect(ex.solution.length % 2).toBe(1) // termina com lance do jogador
        for (const uci of ex.solution) play(start, uci)
        const isMateTheme = (ex.themes || []).some((t) => /^mate/.test(t))
        if (isMateTheme) expect(start.isCheckmate()).toBe(true)
      }

      // "result" declara o que o texto promete (mate, afogamento, xeque)
      if (ex.result) {
        if (ex.expected) play(start, ex.expected[0])
        expect(RESULTS[ex.result](start)).toBe(true)
      }
    })
  })
})
