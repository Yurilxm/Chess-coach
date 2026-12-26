import index from '../data/puzzles/index.json'

// Um chunk por tema: so baixa o que o aluno abrir.
const loaders = import.meta.glob(['../data/puzzles/*.json', '!../data/puzzles/index.json'], { import: 'default' })

export const PUZZLE_GROUPS = [
  { key: 'mates', title: 'Mates', themes: ['mateIn1', 'mateIn2', 'mateIn3', 'backRankMate', 'smotheredMate'] },
  { key: 'basicas', title: 'Táticas essenciais', themes: ['hangingPiece', 'fork', 'pin', 'skewer', 'discoveredAttack', 'trappedPiece'] },
  { key: 'avancadas', title: 'Táticas avançadas', themes: ['attraction', 'deflection', 'capturingDefender', 'sacrifice', 'doubleCheck', 'intermezzo', 'interference', 'clearance', 'xRayAttack', 'quietMove'] },
  { key: 'defesa', title: 'Ataque e defesa', themes: ['defensiveMove', 'kingsideAttack', 'exposedKing'] },
  { key: 'finais', title: 'Finais', themes: ['pawnEndgame', 'rookEndgame', 'bishopEndgame', 'knightEndgame', 'queenEndgame', 'zugzwang'] },
  { key: 'peoes', title: 'Peões e promoção', themes: ['promotion', 'underPromotion', 'enPassant'] },
]

// hint: primeira dica. why: por que o tema funciona (usado na explicacao).
export const THEMES = {
  mateIn1: { title: 'Mate em 1', hint: 'Procure um xeque do qual o rei não possa fugir.', why: 'O rei está em xeque e não há fuga, captura nem bloqueio.' },
  mateIn2: { title: 'Mate em 2', hint: 'Comece por um lance que obrigue a resposta: quase sempre um xeque.', why: 'O primeiro lance tira as opções do rei, e o segundo conclui o mate.' },
  mateIn3: { title: 'Mate em 3', hint: 'Calcule apenas lances forçados: xeques, capturas e ameaças de mate.', why: 'Cada lance é forçado, então dá para calcular até o fim.' },
  backRankMate: { title: 'Mate do corredor', hint: 'O rei está preso pelos próprios peões. Como chegar à última fileira?', why: 'Os peões do próprio rei bloqueiam a fuga, e a última fileira fica fatal.' },
  smotheredMate: { title: 'Mate sufocado', hint: 'As peças do adversário tiram as casas do rei. Falta o cavalo.', why: 'O rei está cercado pelas próprias peças, e o cavalo salta por cima delas.' },
  hangingPiece: { title: 'Peça pendurada', hint: 'Alguma peça adversária está sem defesa suficiente.', why: 'A peça estava sem defesa suficiente e podia ser ganha.' },
  fork: { title: 'Garfo', hint: 'Procure uma casa que ataque dois alvos ao mesmo tempo.', why: 'Uma única peça ataca dois alvos, e o adversário só salva um.' },
  pin: { title: 'Cravada', hint: 'Há uma peça que não pode sair do lugar sem expor outra maior.', why: 'A peça cravada não pode sair sem expor algo mais valioso atrás dela.' },
  skewer: { title: 'Espeto', hint: 'Ataque a peça valiosa da frente: o que há atrás dela?', why: 'A peça mais valiosa precisa sair da frente, e a de trás é capturada.' },
  discoveredAttack: { title: 'Ataque descoberto', hint: 'Uma peça sua esconde a ação de outra.', why: 'Ao sair da frente, uma peça ameaça algo e abre a linha de outra.' },
  trappedPiece: { title: 'Peça presa', hint: 'Uma peça adversária quase não tem casas para onde ir.', why: 'A peça atacada não tem casa segura para fugir.' },
  attraction: { title: 'Atração', hint: 'Em qual casa você gostaria que o rei ou a dama estivesse?', why: 'O sacrifício puxa a peça para a casa em que o golpe funciona.' },
  deflection: { title: 'Desvio', hint: 'Qual peça adversária tem uma tarefa que não pode largar?', why: 'A peça defensora é obrigada a abandonar o que protegia.' },
  capturingDefender: { title: 'Eliminar o defensor', hint: 'Quem está defendendo o alvo? Elimine-o.', why: 'Sem o defensor, o alvo fica desprotegido.' },
  sacrifice: { title: 'Sacrifício', hint: 'Entregar material pode abrir caminho para algo maior.', why: 'O material entregue volta com lucro, ou o ataque decide.' },
  doubleCheck: { title: 'Xeque duplo', hint: 'Duas peças podem dar xeque no mesmo lance.', why: 'Contra dois xeques ao mesmo tempo, o rei é obrigado a se mover.' },
  intermezzo: { title: 'Lance intermediário', hint: 'Não recapture de imediato: existe uma ameaça maior antes?', why: 'Antes da resposta esperada, entra uma ameaça que não pode ser ignorada.' },
  interference: { title: 'Interferência', hint: 'Corte a ligação entre duas peças adversárias.', why: 'Uma peça no meio do caminho corta a defesa do adversário.' },
  clearance: { title: 'Liberação de linha', hint: 'Uma peça sua está atrapalhando outra.', why: 'A peça sai da frente e libera a casa ou a linha para a outra.' },
  xRayAttack: { title: 'Raio X', hint: 'Sua peça também age através de outra peça.', why: 'A peça defende ou ataca através de outra na mesma linha.' },
  quietMove: { title: 'Lance silencioso', hint: 'Nem xeque nem captura: crie uma ameaça impossível de parar.', why: 'Sem xeque nem captura, o lance cria uma ameaça sem defesa.' },
  defensiveMove: { title: 'Defesa', hint: 'Primeiro veja o que o adversário ameaça.', why: 'É o único lance que neutraliza a ameaça e mantém a posição.' },
  kingsideAttack: { title: 'Ataque ao roque', hint: 'O rei rocado está com poucos defensores.', why: 'Há mais peças atacando o roque do que defendendo.' },
  exposedKing: { title: 'Rei exposto', hint: 'O rei adversário está sem proteção de peões.', why: 'Sem peões em volta, o rei fica sujeito a xeques que ganham tempo.' },
  pawnEndgame: { title: 'Final de peões', hint: 'Conte os lances até a promoção e lembre da oposição.', why: 'Em finais de peões, um tempo decide quem promove.' },
  rookEndgame: { title: 'Final de torres', hint: 'Torre ativa vale mais que peão.', why: 'A torre ativa corta o rei e apoia o peão passado.' },
  bishopEndgame: { title: 'Final de bispos', hint: 'Repare na cor das casas do bispo.', why: 'O bispo só controla uma cor, e isso define o que pode ser defendido.' },
  knightEndgame: { title: 'Final de cavalos', hint: 'O cavalo é lento para parar peões distantes.', why: 'O cavalo sofre contra peões passados e brilha com garfos.' },
  queenEndgame: { title: 'Final de damas', hint: 'Procure xeques que ganhem tempo.', why: 'Os xeques da dama ganham tempo para promover ou capturar.' },
  zugzwang: { title: 'Zugzwang', hint: 'E se o adversário fosse obrigado a jogar agora?', why: 'Qualquer lance do adversário piora a posição dele.' },
  promotion: { title: 'Promoção', hint: 'Um peão está perto de virar dama.', why: 'O peão chega à última fileira e o adversário não consegue impedir.' },
  underPromotion: { title: 'Subpromoção', hint: 'Virar dama nem sempre é o melhor.', why: 'Outra peça resolve o que a dama não resolve: um garfo ou evitar afogamento.' },
  enPassant: { title: 'En passant', hint: 'O último lance do adversário foi um avanço duplo de peão.', why: 'A captura en passant só vale logo após o avanço duplo, e abre linhas inesperadas.' },
}

// Temas do treino recomendado (os demais sao raros demais para o comeco).
export const CORE_THEMES = ['mateIn1', 'mateIn2', 'backRankMate', 'hangingPiece', 'fork', 'pin', 'skewer', 'discoveredAttack', 'trappedPiece', 'attraction', 'deflection', 'defensiveMove', 'promotion', 'pawnEndgame', 'rookEndgame']

export const DIFFICULTIES = [
  { key: 'easy', title: 'Fácil', min: 0, max: 1000 },
  { key: 'medium', title: 'Médio', min: 1000, max: 1600 },
  { key: 'hard', title: 'Difícil', min: 1600, max: 9999 },
]

export const PUZZLE_TOTAL = index.total

export function countPuzzles(theme, difficulty) {
  const bands = index.themes[theme]?.bands || {}
  return Object.entries(bands)
    .filter(([band]) => !difficulty || (Number(band) >= difficulty.min && Number(band) < difficulty.max))
    .reduce((sum, [, n]) => sum + n, 0)
}

export function parsePuzzle([id, fen, moves, rating, themes], theme) {
  const [setup, ...solution] = moves.split(' ')
  return { id, theme, fen, setup: [setup], solution, rating, themes: themes.split(' '), failure: 'Não é a solução. Tente de novo.' }
}

const cache = new Map()

/** Carrega os puzzles de um tema, ordenados por rating. */
export async function loadTheme(theme) {
  if (!cache.has(theme)) {
    const loader = loaders[`../data/puzzles/${theme}.json`]
    if (!loader) throw new Error(`Tema desconhecido: ${theme}`)
    const rows = await loader()
    cache.set(theme, rows.map((row) => parsePuzzle(row, theme)))
  }
  return cache.get(theme)
}
