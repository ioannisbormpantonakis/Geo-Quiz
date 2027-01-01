// Regenerates src/countries.json from the world-countries package: npm run data
import { readFileSync, writeFileSync } from 'node:fs'

const read = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'))
const source = read('../node_modules/world-countries/countries.json')
const atlas = read('../node_modules/world-atlas/countries-50m.json')
const mapIds = new Set(atlas.objects.countries.geometries.map((g) => g.id))

const NON_UN = new Set(['VA', 'PS', 'XK', 'TW'])
// The UN groups Cyprus under Western Asia; world-countries puts it in Europe.
const REGION_OVERRIDES = { CY: 'Asia' }

function regionOf(c) {
  if (REGION_OVERRIDES[c.cca2]) return REGION_OVERRIDES[c.cca2]
  if (c.region !== 'Americas') return c.region
  return c.subregion === 'South America' ? 'South America' : 'North America'
}

const countries = source
  .map((c) => ({
    code: c.cca2,
    id: c.ccn3,
    name: c.name.common,
    region: regionOf(c),
    ask: c.unMember || NON_UN.has(c.cca2),
  }))
  .filter((c) => c.ask || mapIds.has(c.id))
  .sort((a, b) => a.code.localeCompare(b.code))

writeFileSync(
  new URL('../src/countries.json', import.meta.url),
  '[\n' + countries.map((c) => '  ' + JSON.stringify(c)).join(',\n') + '\n]\n',
)
console.log(`${countries.length} places, ${countries.filter((c) => c.ask).length} asked`)
