import { useMemo } from 'react'
import ChessBoard from './ChessBoard'
import PromotionModal from './PromotionModal'

/** Tabuleiro ligado a um usePuzzleSolver. */
function ExerciseBoard({ solver, boardWidth = 440 }) {
  const highlight = solver.hintMove
  const autoShapes = useMemo(
    () => (highlight ? [{ orig: highlight.slice(0, 2), dest: highlight.slice(2, 4) || undefined, brush: 'green' }] : []),
    [highlight],
  )
  return (
    <>
      <ChessBoard
        key={solver.boardKey}
        fen={solver.fen}
        boardWidth={boardWidth}
        orientation={solver.playerColor}
        turnColor={solver.turnColor}
        movableColor={solver.status === 'solving' ? solver.playerColor : undefined}
        lastMove={solver.lastMove}
        dests={solver.dests}
        onAfterMove={(from, to) => solver.tryMove(from, to)}
        autoShapes={autoShapes}
      />
      {solver.pendingPromotion && (
        <PromotionModal
          color={solver.pendingPromotion.color}
          onChoose={solver.choosePromotion}
          onCancel={solver.cancelPromotion}
        />
      )}
    </>
  )
}

export default ExerciseBoard
