import data from './countries.json'

export const REGIONS = ['Africa', 'Asia', 'Europe', 'North America', 'South America', 'Oceania'] as const
export type Region = (typeof REGIONS)[number] | 'All regions'

export interface Country {
  code: string
  id: string
  name: string
  region: string
  ask: boolean
}

/** Map shapes that have no ISO number in the map data. Only Kosovo is ever asked. */
export const UNNUMBERED: Record<string, { code: string; name: string }> = {
  Kosovo: { code: 'XK', name: 'Kosovo' },
  Somaliland: { code: 'x-somaliland', name: 'Somaliland' },
  'N. Cyprus': { code: 'x-northern-cyprus', name: 'Northern Cyprus' },
  'Indian Ocean Ter.': { code: 'x-indian-ocean', name: 'Australian Indian Ocean Territories' },
  'Siachen Glacier': { code: 'x-siachen', name: 'Siachen Glacier' },
}

export const COUNTRIES: Country[] = data
export const BY_CODE = new Map(COUNTRIES.map((c) => [c.code, c]))
export const BY_ID = new Map(COUNTRIES.map((c) => [c.id, c]))

const extraNames = new Map(Object.values(UNNUMBERED).map((u) => [u.code, u.name]))
export const nameOf = (code: string) => BY_CODE.get(code)?.name ?? extraNames.get(code) ?? 'Unknown place'

export const askedIn = (region: Region) =>
  COUNTRIES.filter((c) => c.ask && (region === 'All regions' || c.region === region)).map((c) => c.code)

/** Flags that can't be told apart by eye, so flag-only questions also name the region. */
export const LOOKALIKE_FLAGS = new Set(['TD', 'RO', 'ID', 'MC'])
