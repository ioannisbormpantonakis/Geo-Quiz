export const HELP_AFTER = 5

export interface Quiz {
  queue: string[]
  index: number
  /** Wrong clicks on the current question. */
  misses: number
  /** The latest wrong click on the current question. */
  lastWrong: string | null
  phase: 'asking' | 'found' | 'done'
  /** Countries not found on the first click. */
  missed: string[]
}

export type Action = { type: 'click'; code: string } | { type: 'next' }

export function shuffle<T>(items: readonly T[], random = Math.random): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

export const startQuiz = (queue: string[]): Quiz => ({
  queue,
  index: 0,
  misses: 0,
  lastWrong: null,
  phase: queue.length ? 'asking' : 'done',
  missed: [],
})

export const target = (q: Quiz) => q.queue[q.index]
export const needsHelp = (q: Quiz) => q.phase === 'asking' && q.misses >= HELP_AFTER

/** Questions answered so far, and how many of those were right on the first click. */
export function score(q: Quiz) {
  const answered = q.index + (q.phase === 'found' ? 1 : 0)
  const missedAnswered = q.missed.length - (q.phase === 'asking' && q.misses > 0 ? 1 : 0)
  const firstTry = answered - missedAnswered
  return { firstTry, answered, percent: answered ? Math.round((100 * firstTry) / answered) : 0 }
}

export function quizReducer(q: Quiz, action: Action): Quiz {
  if (action.type === 'next') {
    if (q.phase !== 'found') return q
    const index = q.index + 1
    return { ...q, index, misses: 0, lastWrong: null, phase: index < q.queue.length ? 'asking' : 'done' }
  }
  if (q.phase !== 'asking') return q
  if (action.code === target(q)) return { ...q, phase: 'found', lastWrong: null }
  return {
    ...q,
    misses: q.misses + 1,
    lastWrong: action.code,
    missed: q.misses === 0 ? [...q.missed, target(q)] : q.missed,
  }
}
