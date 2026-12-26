import { useCallback, useState } from 'react'
import { loadTraining, recordResult, saveTraining } from '../utils/training'

export function useTraining() {
  const [state, setState] = useState(loadTraining)

  const record = useCallback((puzzle, result) => {
    // Le do disco: outra aba ou a revisao de partida pode ter gravado antes.
    const next = recordResult(loadTraining(), puzzle, result)
    saveTraining(next)
    setState(next)
  }, [])

  return { state, record }
}
