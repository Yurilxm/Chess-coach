// Convencao: evaluation.value e sempre na perspectiva das BRANCAS.
// Mate ja dado vem como { type: 'mate', value: 0, winner: 'w' | 'b' }.

function mateWinner(evaluation) {
  if (evaluation.value === 0) return evaluation.winner === 'w' ? 'w' : 'b'
  return evaluation.value > 0 ? 'w' : 'b'
}

export function formatEvalScore(evaluation) {
  if (!evaluation) return ''
  if (evaluation.type === 'mate') {
    return evaluation.value === 0 ? '#' : `M${Math.abs(evaluation.value)}`
  }
  const val = evaluation.value / 100
  return val > 0 ? `+${val.toFixed(1)}` : val.toFixed(1)
}

/**
 * Retorna um número de 0 a 100: o quanto da barra deve ficar
 * preenchida a favor das BRANCAS.
 */
export function evalToWhitePercent(evaluation) {
  if (!evaluation) return 50
  if (evaluation.type === 'mate') {
    return mateWinner(evaluation) === 'w' ? 97 : 3
  }
  const val = Math.max(-600, Math.min(600, evaluation.value))
  return ((val + 600) / 1200) * 100
}

export function evalDescriptionPt(evaluation) {
  if (!evaluation) return 'Posição inicial'
  if (evaluation.type === 'mate') {
    const side = mateWinner(evaluation) === 'w' ? 'brancas' : 'pretas'
    if (evaluation.value === 0) return `Xeque-mate das ${side}`
    return `Mate em ${Math.abs(evaluation.value)} para as ${side}`
  }
  const val = evaluation.value / 100
  if (val > 3) return 'Posição vencedora para as brancas'
  if (val > 1.5) return 'Vantagem clara das brancas'
  if (val > 0.5) return 'Leve vantagem das brancas'
  if (val > -0.5) return 'Posição equilibrada'
  if (val > -1.5) return 'Leve vantagem das pretas'
  if (val > -3) return 'Vantagem clara das pretas'
  return 'Posição vencedora para as pretas'
}

/**
 * Compara a linha selecionada com a melhor (ou a melhor com a segunda), do
 * ponto de vista de quem joga (`turn`: 'w' | 'b').
 */
export function getRiskText(lines, selectedIndex, turn = 'w') {
  const selected = lines?.[selectedIndex]?.evaluation
  const compare = lines?.[selectedIndex === 0 ? 1 : 0]?.evaluation
  if (!selected || !compare) return 'Análise de risco indisponível'

  if (selected.type !== compare.type) {
    return selectedIndex === 0
      ? 'Atenção: a segunda opção leva a uma situação drasticamente diferente. Jogue o melhor lance!'
      : 'Atenção: esta opção leva a uma situação drasticamente diferente da melhor linha'
  }

  const side = turn === 'b' ? -1 : 1
  if (selected.type === 'mate') {
    const mine = side * selected.value
    const other = side * compare.value
    if (mine < 0 && other < 0) return 'Todas as linhas analisadas perdem por mate'
    if ((mine > 0) !== (other > 0)) {
      return mine > 0
        ? 'Alerta: a segunda opção permite o mate do adversário'
        : 'Alerta: esta opção permite o mate do adversário'
    }
    if (selectedIndex === 0) return 'Há outras linhas que também levam ao mate'
    return mine - other >= 3
      ? 'Também dá mate, mas demora mais que a melhor linha'
      : 'Esta opção também leva ao mate'
  }

  // Quanto a pior das duas linhas perde em relacao a outra.
  const gap = Math.abs(selected.value - compare.value)
  if (selectedIndex === 0) {
    if (gap > 150) return 'Alerta: a segunda opção é muito inferior. Jogue o melhor lance com precisão!'
    if (gap > 70) return 'A segunda opção é consideravelmente pior. Prefira o melhor lance'
    if (gap > 30) return 'Existem alternativas razoáveis, mas o melhor lance é claramente superior'
    return 'Há várias opções viáveis nesta posição'
  }
  const loss = side * (compare.value - selected.value)
  if (loss > 150) return 'Alerta: esta opção é muito inferior à melhor linha'
  if (loss > 70) return 'Esta opção é consideravelmente pior que a melhor'
  if (loss > 30) return 'Esta opção é razoável, mas inferior à melhor'
  return 'Esta opção é quase tão boa quanto a melhor'
}
