import { geoArea, geoNaturalEarth1, geoPath } from 'd3-geo'
import type { Feature, FeatureCollection, MultiPolygon, Polygon } from 'geojson'
import { feature } from 'topojson-client'
import type { GeometryCollection, Topology } from 'topojson-specification'
import atlas from 'world-atlas/countries-50m.json'
import { BY_CODE, BY_ID, type Region, UNNUMBERED } from './countries'

export const WIDTH = 1200
export const HEIGHT = 640
export const MAX_ZOOM = 60
/** A country drawn smaller than this gets a dot to click instead. */
export const DOT_BELOW = 12
/** Clicks this close to a dot always hit it; over open sea the reach is longer. */
const DOT_REACH = 5
const DOT_REACH_AT_SEA = 12

export interface Shape {
  code: string
  d: string
}
export interface Spot {
  code: string
  x: number
  y: number
  /** Drawn size of the largest landmass before zooming. */
  size: number
}
export interface WorldMap {
  shapes: Shape[]
  /** One per asked country. */
  spots: Spot[]
}

/** What each region's starting view covers: west, east, south, north. */
const VIEWS: Record<Region, [number, number, number, number]> = {
  'All regions': [-168, 190, -57, 80],
  Africa: [-26, 60, -36, 38],
  Asia: [26, 146, -11, 55],
  Europe: [-25, 50, 34, 71],
  'North America': [-168, -52, 7, 72],
  'South America': [-82, -34, -56, 13],
  Oceania: [112, 205, -48, 20],
}

/** Tuvalu is absent from the map data; Kiribati's dot belongs at its capital, not its largest atoll. */
const FIXED_SPOTS: Record<string, [number, number]> = { TV: [179.2, -8.52], KI: [173, 1.4] }

type Land = Feature<Polygon | MultiPolygon, { name: string }>

const topology = atlas as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>
const features = (feature(topology, topology.objects.countries) as FeatureCollection<Polygon | MultiPolygon, { name: string }>)
  .features
const codeOf = (f: Land) => BY_ID.get(String(f.id))?.code ?? UNNUMBERED[f.properties.name]?.code

function largestPolygon(f: Land): Polygon {
  if (f.geometry.type === 'Polygon') return f.geometry
  const polygons = f.geometry.coordinates.map((coordinates): Polygon => ({ type: 'Polygon', coordinates }))
  return polygons.reduce((a, b) => (geoArea(b) > geoArea(a) ? b : a))
}

const lands = features.flatMap((f) => {
  const code = codeOf(f)
  return code ? [{ code, f, main: largestPolygon(f) }] : []
})

export function buildMap(region: Region): WorldMap {
  const [west, east, south, north] = VIEWS[region]
  const middle = (west + east) / 2
  const edge = [0, 0.25, 0.5, 0.75, 1].flatMap((t) => {
    const lon = west + t * (east - west)
    const lat = south + t * (north - south)
    return [[lon, south], [lon, north], [west, lat], [east, lat]]
  })
  const projection = geoNaturalEarth1()
    .rotate([-middle, 0])
    .fitExtent([[10, 10], [WIDTH - 10, HEIGHT - 10]], { type: 'MultiPoint', coordinates: edge })
  const path = geoPath(projection).digits(2)

  const spots = new Map<string, Spot>()
  for (const { code, main } of lands) {
    if (!BY_CODE.get(code)?.ask) continue
    const [[x0, y0], [x1, y1]] = path.bounds(main)
    const size = Math.max(x1 - x0, y1 - y0)
    if (size <= (spots.get(code)?.size ?? -1)) continue
    const [x, y] = path.centroid(main)
    spots.set(code, { code, x, y, size })
  }
  for (const [code, lonLat] of Object.entries(FIXED_SPOTS)) {
    const [x, y] = projection(lonLat)!
    spots.set(code, { code, x, y, size: 0 })
  }
  return {
    shapes: lands.map(({ code, f }) => ({ code, d: path(f) ?? '' })),
    spots: [...spots.values()],
  }
}

export const hasDot = (spot: Spot, zoom: number) => spot.size * zoom < DOT_BELOW

/** Decides what a click hit: the nearest dot if close enough, else the country under the pointer. */
export function pick(spots: Spot[], zoom: number, x: number, y: number, under: string | null): string | null {
  let nearest: string | null = null
  let best = Infinity
  for (const spot of spots) {
    if (!hasDot(spot, zoom)) continue
    const distance = Math.hypot(spot.x - x, spot.y - y) * zoom
    if (distance < best) [nearest, best] = [spot.code, distance]
  }
  return best <= (under ? DOT_REACH : DOT_REACH_AT_SEA) ? nearest : under
}
