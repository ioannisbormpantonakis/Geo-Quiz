import { expect, test } from 'vitest'
import { askedIn, BY_CODE, nameOf, type Region, REGIONS } from './countries'
import { flagUrl } from './flags'
import { buildMap, hasDot, MAX_ZOOM, pick } from './geo'

const all = askedIn('All regions')

test('197 countries, each in exactly one region', () => {
  expect(all).toHaveLength(197)
  expect(REGIONS.flatMap((r) => askedIn(r)).sort()).toEqual([...all].sort())
})

test('every country has a name and a flag', () => {
  expect(all.filter((c) => !BY_CODE.get(c)?.name || !flagUrl(c))).toEqual([])
})

test('every shape on the map can be identified', () => {
  const { shapes } = buildMap('All regions')
  expect(shapes).toHaveLength(241)
  expect(shapes.filter((s) => nameOf(s.code) === 'Unknown place')).toEqual([])
})

test.each<Region>(['All regions', ...REGIONS])('every country in %s has its own clickable spot', (region) => {
  const { shapes, spots } = buildMap(region)
  for (const code of askedIn(region)) {
    const spot = spots.find((s) => s.code === code)
    expect(spot, code).toBeDefined()
    if (hasDot(spot!, 1)) expect(pick(spots, MAX_ZOOM, spot!.x, spot!.y, code), code).toBe(code)
    else expect(shapes.some((s) => s.code === code && s.d), code).toBe(true)
  }
})

test('clicks prefer the nearest dot, then land, and ignore open sea', () => {
  const spots = [
    { code: 'MT', x: 100, y: 100, size: 1 },
    { code: 'VA', x: 106, y: 100, size: 0 },
  ]
  expect(pick(spots, 1, 102, 100, null)).toBe('MT')
  expect(pick(spots, 1, 105, 100, 'IT')).toBe('VA')
  expect(pick(spots, 1, 114, 100, 'IT')).toBe('IT')
  expect(pick(spots, 1, 114, 100, null)).toBe('VA')
  expect(pick(spots, 1, 200, 200, null)).toBeNull()
})
