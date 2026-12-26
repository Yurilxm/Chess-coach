import { useState, useCallback, useRef } from 'react'
import { ENDPOINTS } from '../utils/apiConfig'

export function useGameReview() {
  const [review, setReview] = useState(null)
  const [reviewLoading, setReviewLoading] = useState(false)
  const [reviewError, setReviewError] = useState(null)
  const controllerRef = useRef(null)

  const requestReview = useCallback(async (history, playerColor, resigned = false) => {
    if (!history || history.length === 0) return

    controllerRef.current?.abort()
    const controller = new AbortController()
    controllerRef.current = controller

    setReviewLoading(true)
    setReview(null)
    setReviewError(null)

    try {
      const response = await fetch(ENDPOINTS.review, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ history, player_color: playerColor, resigned }),
        signal: controller.signal,
      })
      if (!response.ok) throw new Error('Falha na revisão')
      const data = await response.json()
      if (controller.signal.aborted) return
      if (data.result === 'Erro') throw new Error('Revisão indisponível')
      setReview(data)
      return data
    } catch (err) {
      if (controller.signal.aborted) return
      console.error('Erro na revisão:', err)
      setReviewError('Não foi possível analisar a partida.')
    } finally {
      if (controllerRef.current === controller) {
        controllerRef.current = null
        setReviewLoading(false)
      }
    }
  }, [])

  const clearReview = useCallback(() => {
    controllerRef.current?.abort()
    controllerRef.current = null
    setReviewLoading(false)
    setReview(null)
    setReviewError(null)
  }, [])

  return { review, reviewLoading, reviewError, requestReview, clearReview }
}
