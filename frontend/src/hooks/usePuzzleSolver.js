import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Chess } from 'chess.js'
import { explainMistake } from '../utils/explain'
import { applySetup, buildDests, turnFromFen, validateMove } from '../utils/lessonValidator'

const REPLY_DELAY = 450
const REVEAL_DELAY = 800

/**
 * Um exercicio tem UM destes formatos:
 *  - solution: ['a1a8', 'g8h7', ...]  linha completa, alternando jogador e
 *    adversario. O jogador precisa acertar todos os lances dele.
 *  - expected: ['g1f3', 'g1h3']       lance unico, com alternativas validas.
 */
function getLine(exercise) {
  return exercise?.solution || (exercise?.expected ? [exercise.expected[0]] : [])
}

function initialState(exercise) {
  return {
    exercise,
    fen: exercise ? applySetup(exercise.fen, exercise.setup) : '',
    ply: 0,
    status: 'solving', // solving | replying | solved | revealed
    feedback: null,
    mistakes: 0,
    hintLevel: 0, // 1 = ideia, 2 = peca, 3 = casa de destino
    maxHint: 0,
    lastMove: exercise?.setup?.length ? squares(exercise.setup.at(-1)) : undefined,
    pendingPromotion: null,
    boardKey: 0,
  }
}

function squares(uci) {
  return [uci.slice(0, 2), uci.slice(2, 4)]
}

function playUci(state, uci) {
  const chess = new Chess(state.fen)
  chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] })
  // As dicas de peca e destino valem so para o lance atual
  return { ...state, fen: chess.fen(), ply: state.ply + 1, lastMove: squares(uci), hintLevel: Math.min(state.hintLevel, 1) }
}

export function usePuzzleSolver(exercise, { onSolved, onMistake } = {}) {
  const [state, setState] = useState(() => initialState(exercise))
  // Exercicio novo: recomeca do zero ainda neste render.
  if (state.exercise !== exercise) setState(initialState(exercise))

  const callbacksRef = useRef({})
  useEffect(() => { callbacksRef.current = { onSolved, onMistake } }, [onSolved, onMistake])

  const line = useMemo(() => getLine(exercise), [exercise])

  // Resposta do adversario, ou reproducao da solucao revelada.
  useEffect(() => {
    const isReply = state.status === 'replying'
    const isReveal = state.status === 'revealed' && state.ply < line.length
    if (!isReply && !isReveal) return
    const timer = setTimeout(() => {
      setState((s) => {
        const next = playUci(s, line[s.ply])
        return isReply ? { ...next, status: 'solving' } : next
      })
    }, isReply ? REPLY_DELAY : REVEAL_DELAY)
    return () => clearTimeout(timer)
  }, [state.status, state.ply, line])

  const tryMove = useCallback((from, to, promotion) => {
    if (!exercise || state.status !== 'solving') return
    const chess = new Chess(state.fen)

    const isPromotion = chess.get(from)?.type === 'p' && /[18]/.test(to[1])
    if (isPromotion && !promotion) {
      setState((s) => ({ ...s, pendingPromotion: { from, to, color: chess.turn() } }))
      return
    }

    const targets = exercise.solution ? [exercise.solution[state.ply]] : exercise.expected
    const result = validateMove(chess, from, to, promotion, targets)
    // Qualquer mate resolve: em mates pode haver mais de uma solucao.
    const isMate = result.status !== 'illegal' && result.move.san.endsWith('#')

    if (result.status !== 'correct' && !isMate) {
      if (result.status === 'wrong') callbacksRef.current.onMistake?.()
      setState((s) => ({
        ...s,
        pendingPromotion: null,
        mistakes: s.mistakes + (result.status === 'wrong' ? 1 : 0),
        boardKey: s.boardKey + 1, // devolve a peca para a casa de origem
        feedback: result.status === 'wrong'
          ? { status: 'wrong', message: exercise.failure || 'Não é a solução. Tente de novo.', detail: explainMistake(state.fen, from + to + (promotion || '')) }
          : { status: 'illegal', message: 'Lance ilegal.' },
      }))
      return
    }

    const done = isMate || state.ply + 1 >= line.length
    if (done) callbacksRef.current.onSolved?.({ mistakes: state.mistakes, hints: state.maxHint })
    setState((s) => ({
      ...playUci(s, from + to + (promotion || '')),
      pendingPromotion: null,
      status: done ? 'solved' : 'replying',
      feedback: done
        ? { status: 'correct', message: exercise.success || 'Correto!' }
        : { status: 'progress', message: 'Boa! Continue: ainda há mais lances.' },
    }))
  }, [exercise, line, state.fen, state.ply, state.status, state.mistakes, state.maxHint])

  const choosePromotion = useCallback((code) => {
    if (state.pendingPromotion) tryMove(state.pendingPromotion.from, state.pendingPromotion.to, code)
  }, [state.pendingPromotion, tryMove])

  const cancelPromotion = useCallback(() => {
    setState((s) => ({ ...s, pendingPromotion: null, boardKey: s.boardKey + 1 }))
  }, [])

  const showHint = useCallback(() => {
    setState((s) => {
      if (s.status !== 'solving') return s
      const hintLevel = Math.min(3, s.hintLevel + 1)
      return { ...s, hintLevel, maxHint: Math.max(s.maxHint, hintLevel) }
    })
  }, [])

  const reveal = useCallback(() => {
    setState((s) => (s.status === 'solved' ? s : {
      ...s,
      status: 'revealed',
      feedback: { status: 'revealed', message: 'Veja a solução no tabuleiro.' },
    }))
  }, [])

  const reset = useCallback(() => {
    setState((s) => ({ ...initialState(s.exercise), boardKey: s.boardKey + 1 }))
  }, [])

  const playerColor = useMemo(
    () => (exercise && turnFromFen(applySetup(exercise.fen, exercise.setup)) === 'b' ? 'black' : 'white'),
    [exercise],
  )
  const canMove = state.status === 'solving'
  const nextMove = canMove ? line[state.ply] : null
  const dests = useMemo(
    () => (canMove && state.fen ? buildDests(state.fen) : new Map()),
    [canMove, state.fen],
  )

  return {
    fen: state.fen,
    ply: state.ply,
    status: state.status,
    feedback: state.feedback,
    mistakes: state.mistakes,
    lastMove: state.lastMove,
    boardKey: state.boardKey,
    pendingPromotion: state.pendingPromotion,
    isFinished: state.status === 'solved' || (state.status === 'revealed' && state.ply >= line.length),
    hintLevel: state.hintLevel,
    hintMove: nextMove && state.hintLevel >= 2 ? nextMove.slice(0, state.hintLevel === 2 ? 2 : 4) : null,
    playerColor,
    turnColor: state.fen && turnFromFen(state.fen) === 'b' ? 'black' : 'white',
    dests,
    tryMove,
    choosePromotion,
    cancelPromotion,
    showHint,
    reveal,
    reset,
  }
}
