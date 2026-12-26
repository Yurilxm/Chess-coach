/**
 * Progresso do treino: rating por tema, revisao espacada dos erros e dias
 * de estudo. Funcoes puras sobre um estado simples, salvo no localStorage.
 */
const STORAGE_KEY = 'chess-coach:training:v1'
const START_RATING = 800
const DAY = 24 * 60 * 60 * 1000
const MAX_REVIEWS = 300

// Um erro volta em 1, 3, 7 e 21 dias; acertando todas, sai da lista.
export const REVIEW_DAYS = [1, 3, 7, 21]

export function emptyTraining() {
  return { version: 1, themes: {}, seen: {}, reviews: {}, days: {} }
}

export function loadTraining() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY))
    return parsed && typeof parsed === 'object' ? { ...emptyTraining(), ...parsed } : emptyTraining()
  } catch {
    return emptyTraining()
  }
}

export function saveTraining(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    return true
  } catch {
    return false
  }
}

function dayKey(time) {
  const d = new Date(time)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Rating no tema. Tema novo comeca pela media do que ja foi treinado. */
export function ratingOf(state, theme) {
  if (state.themes[theme]) return Math.round(state.themes[theme].rating)
  const played = Object.values(state.themes)
  if (!played.length) return START_RATING
  return Math.round(played.reduce((sum, t) => sum + t.rating, 0) / played.length)
}

export function solvedCount(state, theme) {
  return state.themes[theme]?.solved || 0
}

/** 1 = de primeira; 0,5 = so com a dica do tema; 0 = errou ou viu o lance. */
export function scoreOf({ mistakes = 0, hints = 0, revealed = false }) {
  if (revealed || mistakes > 0 || hints >= 2) return 0
  return hints === 1 ? 0.5 : 1
}

function toReview(puzzle, stage, due) {
  const { id, theme, fen, setup, solution, rating, themes, played } = puzzle
  return { puzzle: { id, theme, fen, setup, solution, rating, themes, played }, stage, due }
}

function capReviews(reviews) {
  const entries = Object.entries(reviews)
  if (entries.length <= MAX_REVIEWS) return reviews
  return Object.fromEntries(entries.sort((a, b) => b[1].due - a[1].due).slice(0, MAX_REVIEWS))
}

/** Registra o resultado de um puzzle. Revisao nao mexe no rating. */
export function recordResult(state, puzzle, result, now = Date.now()) {
  const score = scoreOf(result)
  const next = {
    ...state,
    themes: { ...state.themes },
    seen: { ...state.seen },
    reviews: { ...state.reviews },
    days: { ...state.days, [dayKey(now)]: (state.days[dayKey(now)] || 0) + 1 },
  }
  const review = state.reviews[puzzle.id]

  if (!review && puzzle.rating) {
    const prev = state.themes[puzzle.theme] || { rating: ratingOf(state, puzzle.theme), played: 0, solved: 0 }
    const expected = 1 / (1 + 10 ** ((puzzle.rating - prev.rating) / 400))
    const k = prev.played < 15 ? 48 : 24
    next.themes[puzzle.theme] = {
      rating: Math.max(300, prev.rating + k * (score - expected)),
      played: prev.played + 1,
      solved: prev.solved + (score > 0 ? 1 : 0),
    }
    next.seen[puzzle.theme] = [...new Set([...(state.seen[puzzle.theme] || []), puzzle.id])]
  }

  if (score === 0) {
    next.reviews[puzzle.id] = toReview(puzzle, 0, now + REVIEW_DAYS[0] * DAY)
  } else if (review) {
    const stage = review.stage + 1
    if (stage >= REVIEW_DAYS.length) delete next.reviews[puzzle.id]
    else next.reviews[puzzle.id] = toReview(puzzle, stage, now + REVIEW_DAYS[stage] * DAY)
  }
  next.reviews = capReviews(next.reviews)
  return next
}

/** Coloca posicoes (ex.: erros das proprias partidas) na fila de revisao. */
export function addReviews(state, puzzles, now = Date.now()) {
  const reviews = { ...state.reviews }
  for (const p of puzzles) if (!reviews[p.id]) reviews[p.id] = toReview(p, 0, now)
  return { ...state, reviews: capReviews(reviews) }
}

export function dueReviews(state, now = Date.now()) {
  return Object.values(state.reviews)
    .filter((r) => r.due <= now)
    .sort((a, b) => a.due - b.due)
    .map((r) => r.puzzle)
}

/** Dias seguidos de estudo, contando hoje ou ate ontem. */
export function streak(state, now = Date.now()) {
  const date = new Date(now)
  if (!state.days[dayKey(date)]) date.setDate(date.getDate() - 1)
  let count = 0
  while (state.days[dayKey(date)]) {
    count += 1
    date.setDate(date.getDate() - 1)
  }
  return count
}

/** Sorteia entre os ineditos mais proximos do rating do aluno. */
export function pickPuzzle(state, theme, puzzles, random = Math.random) {
  if (!puzzles.length) return null
  const seen = new Set(state.seen[theme] || [])
  const fresh = puzzles.filter((p) => !seen.has(p.id))
  const target = ratingOf(state, theme)
  const pool = (fresh.length ? fresh : puzzles)
    .slice()
    .sort((a, b) => Math.abs(a.rating - target) - Math.abs(b.rating - target))
    .slice(0, 8)
  return pool[Math.floor(random() * pool.length)]
}

/** Tema para o treino misto: os mais fracos aparecem mais. */
export function pickTheme(state, themes, random = Math.random) {
  const average = themes.reduce((sum, t) => sum + ratingOf(state, t), 0) / themes.length
  const weights = themes.map((t) => 1 + Math.max(0, (average - ratingOf(state, t)) / 100))
  let ticket = random() * weights.reduce((a, b) => a + b, 0)
  for (let i = 0; i < themes.length; i++) {
    ticket -= weights[i]
    if (ticket < 0) return themes[i]
  }
  return themes.at(-1)
}
