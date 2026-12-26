import { useCallback, useRef, useState } from 'react'
import { ENDPOINTS } from '../utils/apiConfig'

export const DIFFICULTY_LEVELS = {
  200:  { name: 'Primeiros passos',  desc: 'Lances aleatórios. Ideal para aprender.' },
  400:  { name: 'Iniciante',          desc: 'Lances básicos, sem cálculo profundo.' },
  600:  { name: 'Aprendiz',           desc: 'Captura peças desprotegidas.' },
  800:  { name: 'Praticante',         desc: 'Controla o centro e desenvolve peças.' },
  1000: { name: 'Intermediário',      desc: 'Calcula táticas simples e pune erros.' },
  1200: { name: 'Competidor',         desc: 'Boa visão tática. Aproveita garfos.' },
  1400: { name: 'Avançado',           desc: 'Sólido estrategicamente.' },
  1600: { name: 'Especialista',       desc: 'Calcula variantes longas.' },
  1800: { name: 'Mestre',             desc: 'Explora fraquezas mínimas.' },
  2000: { name: 'Mestre Elite',       desc: 'Força de clube. Quase sem erros.' },
  2200: { name: 'Desafiante',         desc: 'Nível de campeonato.' },
  2400: { name: 'Grão-Mestre',        desc: 'Força de torneio internacional.' },
  2600: { name: 'Lenda',              desc: 'Nível de elite mundial.' },
  3000: { name: 'Stockfish Máximo',   desc: 'Força total. Desafio definitivo.' },
}

export function useBotPlayer() {
  const [difficulty, setDifficulty] = useState(1000)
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
