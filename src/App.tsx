import { useEffect, useReducer, useState } from 'react'
import { askedIn, BY_CODE, LOOKALIKE_FLAGS, nameOf, type Region, REGIONS } from './countries'
import { flagUrl } from './flags'
import { needsHelp, type Quiz, quizReducer, score, shuffle, startQuiz, target } from './quiz'
import { WorldMap } from './WorldMap'

type Mode = 'flag' | 'name' | 'both'

const MODES: { id: Mode; label: string; hint: string }[] = [
  { id: 'flag', label: 'Flag only', hint: 'See a flag, find its country' },
  { id: 'name', label: 'Name only', hint: 'Read a name, find the country' },
  { id: 'both', label: 'Flag and name', hint: 'See both, find the country' },
]
const ALL_REGIONS: Region[] = ['All regions', ...REGIONS]
const REVEAL_MS = 1800

interface Round {
  id: number
  mode: Mode
  region: Region
  queue: string[]
}

export function App() {
  const [mode, setMode] = useState<Mode>('both')
  const [region, setRegion] = useState<Region>('Europe')
  const [round, setRound] = useState<Round | null>(null)

  const play = (codes: string[]) => setRound((r) => ({ id: (r?.id ?? 0) + 1, mode, region, queue: shuffle(codes) }))

  if (round) return <Game key={round.id} round={round} onPlay={play} onExit={() => setRound(null)} />

  return (
    <main className="panel">
      <h1>GeoQuiz</h1>
      <p className="lead">Find each country on the map. Wrong clicks tell you what you hit, so you learn as you go.</p>
      <fieldset>
        <legend>What you're shown</legend>
        <div className="options modes">
          {MODES.map((m) => (
            <label key={m.id} className="option">
              <input type="radio" name="mode" checked={mode === m.id} onChange={() => setMode(m.id)} />
              <strong>{m.label}</strong>
              <span>{m.hint}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>Region</legend>
        <div className="options regions">
          {ALL_REGIONS.map((r) => (
            <label key={r} className="option">
              <input type="radio" name="region" checked={region === r} onChange={() => setRegion(r)} />
              <strong>{r}</strong>
              <span>{askedIn(r).length} countries</span>
            </label>
          ))}
        </div>
      </fieldset>
      <button className="primary" onClick={() => play(askedIn(region))}>Start</button>
    </main>
  )
}

interface GameProps {
  round: Round
  onPlay: (codes: string[]) => void
  onExit: () => void
}

function Game({ round, onPlay, onExit }: GameProps) {
  const [quiz, dispatch] = useReducer(quizReducer, round.queue, startQuiz)

  useEffect(() => {
    if (quiz.phase !== 'found') return
    const timer = setTimeout(() => dispatch({ type: 'next' }), REVEAL_MS)
    return () => clearTimeout(timer)
  }, [quiz.phase, quiz.index])

  if (quiz.phase === 'done') return <Results quiz={quiz} round={round} onPlay={onPlay} onExit={onExit} />

  const code = target(quiz)
  const found = quiz.phase === 'found'
  const help = needsHelp(quiz)
  const { firstTry, answered } = score(quiz)

  return (
    <div className="game">
      <header>
        <button onClick={onExit}>Quit</button>
        <div className="prompt">
          <Place code={code} mode={found ? 'both' : round.mode} secret={!found} />
        </div>
        <div className="progress">
          <span>Question {quiz.index + 1} of {quiz.queue.length}</span>
          <span>First try: {firstTry}/{answered}</span>
        </div>
      </header>
      <div className={`feedback${found ? ' good' : quiz.lastWrong ? ' bad' : ''}`} role="status">
        {found ? (
          <span>Correct! That's {nameOf(code)}.</span>
        ) : quiz.lastWrong ? (
          <>
            <span>You clicked</span>
            <Place code={quiz.lastWrong} mode={round.mode} />
            <span>{help ? 'The right one is highlighted. Click it to move on.' : 'Try again.'}</span>
          </>
        ) : (
          <span>Click the country on the map. Scroll to zoom, drag to move.</span>
        )}
      </div>
      <WorldMap
        region={round.region}
        correct={found ? code : null}
        wrong={quiz.lastWrong}
        help={help ? code : null}
        flashKey={`${quiz.index}-${quiz.misses}`}
        onPick={(picked) => dispatch({ type: 'click', code: picked })}
      />
    </div>
  )
}

/** A country as its flag, its name or both. `secret` keeps the answer out of the flag's alt text. */
function Place({ code, mode, secret = false }: { code: string; mode: Mode; secret?: boolean }) {
  const url = flagUrl(code)
  const showFlag = mode !== 'name' && url
  // A few disputed areas have no flag in the set, so they are always named.
  const showName = mode !== 'flag' || !url
  return (
    <span className="place">
      {showFlag && <img src={url} alt={secret ? 'Flag to find' : `Flag of ${nameOf(code)}`} />}
      {showName && <strong>{nameOf(code)}</strong>}
      {secret && mode === 'flag' && LOOKALIKE_FLAGS.has(code) && (
        <span className="lookalike">Two flags look like this. Find the one in {BY_CODE.get(code)!.region}.</span>
      )}
    </span>
  )
}

function Results({ quiz, round, onPlay, onExit }: GameProps & { quiz: Quiz }) {
  const { firstTry, answered, percent } = score(quiz)
  return (
    <main className="panel">
      <h1>{firstTry}/{answered}</h1>
      <p className="lead">{percent}% found on the first try in {round.region}.</p>
      {quiz.missed.length > 0 ? (
        <section>
          <h2>Countries to practise</h2>
          <ul className="missed">
            {quiz.missed.map((code) => (
              <li key={code}><Place code={code} mode="both" /></li>
            ))}
          </ul>
        </section>
      ) : (
        <p>You found every country first time.</p>
      )}
      <div className="actions">
        {quiz.missed.length > 0 && (
          <button className="primary" onClick={() => onPlay(quiz.missed)}>Replay missed countries</button>
        )}
        <button onClick={() => onPlay(askedIn(round.region))}>Play {round.region} again</button>
        <button onClick={onExit}>Change mode or region</button>
      </div>
    </main>
  )
}
