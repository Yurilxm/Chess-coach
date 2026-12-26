import { describe, it, expect } from 'vitest'
import { renderHook } from '@testing-library/react'
import { LEARNING_PATH } from './learningPath'
import { useAcademy } from '../hooks/useAcademy'
import { THEMES } from '../utils/puzzles'

describe('trilha', () => {
  const steps = LEARNING_PATH.flatMap((s) => s.steps)

  it('toda licao do app aparece exatamente uma vez', () => {
    const { result } = renderHook(() => useAcademy())
    const inPath = steps.filter((s) => s.lesson).map((s) => s.lesson)
    expect([...inPath].sort()).toEqual(result.current.lessons.map((l) => l.id).sort())
  })

  it('metas de puzzles usam temas que existem', () => {
    for (const step of steps.filter((s) => s.theme)) {
      expect(THEMES[step.theme]).toBeTruthy()
      expect(step.goal).toBeGreaterThan(0)
    }
  })
})
