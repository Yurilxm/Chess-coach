import { useCallback, useRef, useState } from 'react'
import { ENDPOINTS } from '../utils/apiConfig'

// Os parametros de cada nivel ficam em backend/config/settings.py.
export const DIFFICULTY_LEVELS = {
  1: { name: 'Primeiros passos', desc: 'Deixa peças soltas e às vezes não vê o mate. Bom para começar.' },
  2: { name: 'Iniciante', desc: 'Captura o que está solto, mas erra com frequência.' },
  3: { name: 'Casual', desc: 'Desenvolve as peças e pune erros grandes.' },
  4: { name: 'Praticante', desc: 'Vê táticas curtas. Raramente perde uma peça de graça.' },
  5: { name: 'Clube', desc: 'Joga sólido e aproveita imprecisões.' },
  6: { name: 'Especialista', desc: 'Calcula bem e erra pouco.' },
  7: { name: 'Mestre', desc: 'Quase não erra. Muito difícil de vencer.' },
  8: { name: 'Stockfish', desc: 'Sempre o melhor lance que encontra. Sem concessões.' },
}

/** Rotulo do nivel. Partidas antigas guardavam um numero de 200 a 3000. */
export function difficultyLabel(difficulty) {
  const level = DIFFICULTY_LEVELS[difficulty]
  return level ? `Nível ${difficulty} · ${level.name}` : `Rating ${difficulty}`
}

export function useBotPlayer() {
  const [difficulty, setDifficulty] = useState(3)
  const [thinking, setThinking] = useState(false)
  const [error, setError] = useState(null)
  // Controller do pedido em andamento. null = bot livre.
  const controllerRef = useRef(null)

  const requestMove = useCallback(async (fen, history = null) => {
    if (controllerRef.current) return null
    const controller = new AbortController()
    controllerRef.current = controller
    setThinking(true)
    setError(null)

    try {
      const payload = { fen, difficulty }
      if (history && history.length > 0) {
        // Envia so o que o backend precisa (from/to/promotion por lance)
        payload.history = history.map(m => ({
          from: m.from,
          to: m.to,
          promotion: m.promotion || '',
        }))
      }

      const response = await fetch(ENDPOINTS.play, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal,
      })
      if (!response.ok) throw new Error('Falha ao obter lance do bot')
      const data = await response.json()
      if (controller.signal.aborted) return null
      if (!data?.from_square || !data?.to_square) throw new Error('Bot não devolveu um lance')
      return data
    } catch (err) {
      if (controller.signal.aborted) return null
      console.error('Erro no bot:', err)
      setError('O bot não respondeu. Verifique se o servidor local está rodando.')
      return null
    } finally {
      if (controllerRef.current === controller) {
        controllerRef.current = null
        setThinking(false)
      }
    }
  }, [difficulty])

  // Descarta o pedido em andamento (nova partida, troca de modo): a resposta
  // pertence a uma posicao que nao existe mais.
  const cancel = useCallback(() => {
    controllerRef.current?.abort()
    controllerRef.current = null
    setThinking(false)
    setError(null)
  }, [])

  const clearError = useCallback(() => setError(null), [])

  return {
    difficulty,
    setDifficulty,
    thinking,
    error,
    clearError,
    requestMove,
    cancel,
  }
}
