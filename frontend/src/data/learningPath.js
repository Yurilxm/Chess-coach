// Ordem de estudo. Licao: { lesson }. Meta de puzzles: { theme, goal }.
export const LEARNING_PATH = [
  { title: 'Fundamentos', steps: [
    { lesson: 'movimento-peao' }, { lesson: 'movimento-torre' }, { lesson: 'movimento-bispo' },
    { lesson: 'movimento-dama' }, { lesson: 'movimento-rei' }, { lesson: 'movimento-cavalo' },
    { lesson: 'xeque-mate' }, { lesson: 'afogamento' }, { lesson: 'promocao' },
    { lesson: 'roque' }, { lesson: 'en-passant' }, { lesson: 'empate-repeticao' },
  ] },
  { title: 'Primeiros mates', steps: [
    { theme: 'mateIn1', goal: 10 }, { lesson: 'mate-pastor' }, { lesson: 'mate-corredor' },
    { theme: 'backRankMate', goal: 5 }, { lesson: 'mate-rei-dama' }, { lesson: 'mate-rei-torre' },
    { theme: 'mateIn2', goal: 10 },
  ] },
  { title: 'Defesa', steps: [
    { lesson: 'peca-pendurada' }, { theme: 'hangingPiece', goal: 10 }, { theme: 'defensiveMove', goal: 5 },
  ] },
  { title: 'Táticas', steps: [
    { lesson: 'garfo' }, { theme: 'fork', goal: 10 }, { lesson: 'cravada' }, { theme: 'pin', goal: 10 },
    { lesson: 'espeto' }, { theme: 'skewer', goal: 5 }, { lesson: 'ataque-descoberto' },
    { theme: 'discoveredAttack', goal: 5 }, { lesson: 'desvio' }, { theme: 'deflection', goal: 5 },
    { lesson: 'atracao' }, { theme: 'attraction', goal: 5 },
  ] },
  { title: 'Finais', steps: [
    { lesson: 'quadrado-peao' }, { lesson: 'oposicao-reis' }, { theme: 'pawnEndgame', goal: 10 },
    { lesson: 'lucena' }, { lesson: 'philidor' }, { theme: 'rookEndgame', goal: 10 },
  ] },
  { title: 'Aberturas e estratégia', steps: [
    { lesson: 'italiana' }, { lesson: 'ruy-lopez' }, { lesson: 'siciliana' }, { lesson: 'francesa' },
    { lesson: 'caro-kann' }, { lesson: 'bispo-bom-ruim' }, { lesson: 'estrutura-peoes' },
  ] },
]
