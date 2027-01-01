import { expect, test } from 'vitest'
import { HELP_AFTER, needsHelp, type Quiz, quizReducer, score, shuffle, startQuiz } from './quiz'

const click = (q: Quiz, ...codes: string[]) => codes.reduce((s, code) => quizReducer(s, { type: 'click', code }), q)
const next = (q: Quiz) => quizReducer(q, { type: 'next' })

test('a correct click waits on the answer, then moves on', () => {
  const found = click(startQuiz(['FR', 'DE']), 'FR')
  expect(found).toMatchObject({ phase: 'found', index: 0, missed: [] })
  expect(click(found, 'DE')).toBe(found)
  expect(next(found)).toMatchObject({ phase: 'asking', index: 1, misses: 0 })
})

test('a wrong click keeps the question and records the country once', () => {
  const q = click(startQuiz(['FR']), 'ES', 'IT')
  expect(q).toMatchObject({ phase: 'asking', index: 0, misses: 2, lastWrong: 'IT', missed: ['FR'] })
  expect(next(q)).toBe(q)
})

test('help appears after exactly 5 misses and the player still has to click', () => {
  expect(HELP_AFTER).toBe(5)
  const four = click(startQuiz(['FR', 'DE']), 'ES', 'IT', 'ES', 'IT')
  expect(needsHelp(four)).toBe(false)
  const five = click(four, 'ES')
  expect(needsHelp(five)).toBe(true)
  expect(five.phase).toBe('asking')
  const after = next(click(five, 'FR'))
  expect(needsHelp(after)).toBe(false)
  expect(after.missed).toEqual(['FR'])
})

test('15 of 16 on the first try', () => {
  const codes = Array.from({ length: 16 }, (_, i) => `C${i}`)
  let q = startQuiz(codes)
  for (const code of codes) q = next(click(q, ...(code === 'C7' ? ['C0', code] : [code])))
  expect(q.phase).toBe('done')
  expect(score(q)).toEqual({ firstTry: 15, answered: 16, percent: 94 })
})

test('the running score ignores the open question', () => {
  const q = next(click(startQuiz(['FR', 'DE']), 'FR'))
  expect(score(click(q, 'ES'))).toMatchObject({ firstTry: 1, answered: 1 })
  expect(score(click(q, 'ES', 'DE'))).toMatchObject({ firstTry: 1, answered: 2 })
})

test('shuffle keeps every item', () => {
  const items = [1, 2, 3, 4, 5]
  expect(shuffle(items).sort()).toEqual(items)
})
