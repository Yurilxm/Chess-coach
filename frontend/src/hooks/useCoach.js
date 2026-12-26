import { useState, useCallback, useRef } from 'react'
import { ENDPOINTS } from '../utils/apiConfig'

export function useCoach() {
  const [coachExplanation, setCoachExplanation] = useState(null)
  const [coachLoading, setCoachLoading] = useState(false)
  // So a explicacao mais recente pode atualizar a tela.
  const controllerRef = useRef(null)

  const explainMove = useCallback(async (fen, move, evaluation) => {
    if (!fen || !move) return

    controllerRef.current?.abort()
    const controller = new AbortController()
    controllerRef.current = controller

    setCoachLoading(true)
    setCoachExplanation(null)

    try {
      const response = await fetch(ENDPOINTS.coach, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fen, move, evaluation }),
        signal: controller.signal,
      })
      if (!response.ok) throw new Error('Falha na explicação')
      const data = await response.json()
      if (controller.signal.aborted) return
      setCoachExplanation(data.explanation)
      return data
    } catch (err) {
      if (controller.signal.aborted) return
      console.error('Erro no coach:', err)
      setCoachExplanation('O coach está temporariamente indisponível.')
    } finally {
      if (controllerRef.current === controller) {
        controllerRef.current = null
        setCoachLoading(false)
      }
    }
  }, [])

  const clearCoach = useCallback(() => {
    controllerRef.current?.abort()
    controllerRef.current = null
    setCoachLoading(false)
    setCoachExplanation(null)
  }, [])

  return { coachExplanation, coachLoading, explainMove, clearCoach }
}
