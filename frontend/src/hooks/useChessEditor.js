import { useCallback, useRef, useState } from 'react'
import { validateFen } from 'chess.js'
import { createChess, START_FEN } from '../utils/chessHelpers'
import { computeEditorDests } from '../utils/pieceMovement'

const MAX_HISTORY = 50


function turnFromFen(fen) {
  return fen.split(' ')[1] || 'w'
}


export function useChessEditor(initialFen) {
  const fenInicial = initialFen || START_FEN
  const chessRef = useRef(null)
  if (chessRef.current === null) {
    chessRef.current = createChess(fenInicial)
  }

  const historyRef = useRef([])

  // Derivados iniciais vem de um Chess temporario (nao do ref, para
  // nao disparar warning react-hooks/refs).
  const [fen, setFen] = useState(() => createChess(fenInicial).fen())
  const [canUndo, setCanUndo] = useState(false)

  const sync = useCallback(() => {
    setFen(chessRef.current.fen())
    setCanUndo(historyRef.current.length > 0)
  }, [])

  const pushHistory = useCallback(() => {
    historyRef.current.push(chessRef.current.fen())
    if (historyRef.current.length > MAX_HISTORY) historyRef.current.shift()
  }, [])

  const movePiece = useCallback((from, to) => {
    const chess = chessRef.current
    const piece = chess.get(from)
    if (!piece) return
    pushHistory()
    chess.remove(from)
    chess.remove(to)
    chess.put({ type: piece.type, color: piece.color }, to)
    sync()
  }, [sync, pushHistory])

  const placePiece = useCallback((square, type, color) => {
    pushHistory()
    const chess = chessRef.current
    chess.remove(square)
    chess.put({ type, color }, square)
    sync()
  }, [sync, pushHistory])

  const removePiece = useCallback((square) => {
    pushHistory()
    chessRef.current.remove(square)
    sync()
  }, [sync, pushHistory])

  const setSideToMove = useCallback((color) => {
    const chess = chessRef.current
    const parts = chess.fen().split(' ')
    parts[1] = color
    pushHistory()
    try {
      chess.load(parts.join(' '), { skipValidation: true })
      sync()
    } catch {
      historyRef.current.pop()
    }
  }, [sync, pushHistory])

  const reset = useCallback((fenToLoad) => {
    pushHistory()
    chessRef.current = createChess(fenToLoad || START_FEN)
    sync()
  }, [sync, pushHistory])

  const loadFen = useCallback((newFen) => {
    if (!newFen) return false
    if (newFen === chessRef.current.fen()) return true
    // Valida formato do FEN antes de tentar carregar. Sem isso, o
    // load({skipValidation: true}) aceita QUALQUER string e corrompe o
    // board silenciosamente (ex: 'isso nao e FEN' vira '8/8/.../8 nao - - 0 1').
    const check = validateFen(newFen)
    if (!check.ok) return false
    pushHistory()
    try {
      chessRef.current.load(newFen, { skipValidation: true })
      sync()
      return true
    } catch {
      historyRef.current.pop()
      return false
    }
  }, [sync, pushHistory])

  const undo = useCallback(() => {
    const previousFen = historyRef.current.pop()
    if (!previousFen) return false
    chessRef.current.load(previousFen, { skipValidation: true })
    sync()
    return true
  }, [sync])

  const getDests = useCallback(() => {
    return computeEditorDests(createChess(fen).board())
  }, [fen])

  return {
    fen,
    turn: turnFromFen(fen),
    canUndo,
    movePiece,
    placePiece,
    removePiece,
    setSideToMove,
    reset,
    loadFen,
    undo,
    getDests,
  }
}
