import { pointer, select } from 'd3-selection'
import 'd3-transition'
import { type ZoomBehavior, type ZoomTransform, zoom, zoomIdentity, zoomTransform } from 'd3-zoom'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { Region } from './countries'
import { buildMap, hasDot, HEIGHT, MAX_ZOOM, pick, WIDTH } from './geo'

interface Props {
  region: Region
  correct: string | null
  wrong: string | null
  /** Country to highlight and bring into view. */
  help: string | null
  /** Changes with every wrong click, so repeated misses on one country flash again. */
  flashKey: string
  onPick: (code: string) => void
}

export function WorldMap({ region, correct, wrong, help, flashKey, onPick }: Props) {
  const map = useMemo(() => buildMap(region), [region])
  const svgRef = useRef<SVGSVGElement>(null)
  const layerRef = useRef<SVGGElement>(null)
  const zoomRef = useRef<ZoomBehavior<SVGSVGElement, unknown>>(null)
  const beforeHelp = useRef<ZoomTransform | null>(null)
  const [scale, setScale] = useState(1)

  useEffect(() => {
    const behavior = zoom<SVGSVGElement, unknown>()
      .extent([[0, 0], [WIDTH, HEIGHT]])
      .scaleExtent([0.5, MAX_ZOOM])
      .clickDistance(4)
      .on('zoom', (event) => {
        layerRef.current!.setAttribute('transform', event.transform.toString())
        setScale(event.transform.k)
      })
    zoomRef.current = behavior
    const svg = select(svgRef.current!)
    svg.call(behavior).on('dblclick.zoom', null)
    svg.call(behavior.transform, zoomIdentity)
    return () => {
      svg.interrupt().on('.zoom', null)
    }
  }, [map])

  useEffect(() => {
    const spot = help && map.spots.find((s) => s.code === help)
    if (!spot) return
    const svg = select(svgRef.current!)
    const now = zoomTransform(svgRef.current!)
    beforeHelp.current = now
    // Zoom so the country is easy to hit, without zooming out on a player who is already closer.
    const k = Math.min(MAX_ZOOM, Math.max(now.k, Math.min(8, 60 / Math.max(spot.size, 1))))
    const view = zoomIdentity.translate(WIDTH / 2, HEIGHT / 2).scale(k).translate(-spot.x, -spot.y)
    svg.transition().duration(700).call(zoomRef.current!.transform, view)
  }, [help, map])

  // Once the next question starts, go back to the view the player had before help moved it.
  useEffect(() => {
    if (help || correct || !beforeHelp.current) return
    select(svgRef.current!).transition().duration(500).call(zoomRef.current!.transform, beforeHelp.current)
    beforeHelp.current = null
  }, [help, correct])

  const zoomBy = (factor: number) =>
    select(svgRef.current!).transition().duration(200).call(zoomRef.current!.scaleBy, factor)
  const reset = () =>
    select(svgRef.current!).transition().duration(400).call(zoomRef.current!.transform, zoomIdentity)

  const stateOf = (code: string) =>
    code === correct ? ' correct' : code === help ? ' help' : code === wrong ? ' wrong' : ''

  function handleClick(event: React.MouseEvent) {
    const [x, y] = pointer(event.nativeEvent, layerRef.current!)
    const under = (event.target as Element).getAttribute('data-code')
    const code = pick(map.spots, scale, x, y, under)
    if (code) onPick(code)
  }

  return (
    <div className="map">
      <svg ref={svgRef} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} onClick={handleClick} role="img" aria-label="World map">
        <g ref={layerRef}>
          {map.shapes.map((s, i) => {
            const state = stateOf(s.code)
            return (
              <path
                key={state === ' wrong' ? `${i}-${flashKey}` : i}
                d={s.d}
                data-code={s.code}
                className={`land${state}`}
              />
            )
          })}
          {map.spots
            .filter((s) => hasDot(s, scale))
            .map((s) => {
              const state = stateOf(s.code)
              return (
                <circle
                  key={state === ' wrong' ? `${s.code}-${flashKey}` : s.code}
                  cx={s.x}
                  cy={s.y}
                  r={(state ? 6 : 3.5) / scale}
                  data-code={s.code}
                  className={`dot${state}`}
                />
              )
            })}
        </g>
      </svg>
      <div className="zoom">
        <button onClick={() => zoomBy(1.8)} aria-label="Zoom in">+</button>
        <button onClick={() => zoomBy(1 / 1.8)} aria-label="Zoom out">−</button>
        <button className="reset" onClick={reset}>Reset</button>
      </div>
    </div>
  )
}
