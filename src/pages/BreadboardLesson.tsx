import { useState } from 'react'
import { Link } from 'react-router-dom'
import Lesson from '../components/Lesson'
import { Prose, TryIt } from '../components/LessonKit'
import Breadboard, { type HoleId } from '../components/hardware/Breadboard'
import { Resistor } from '../components/hardware/Parts'
import { BB_H, BB_W, bbHole, bbRail, connectedTo, type BbRow, type RailId } from '../components/hardware/geometry'
import type { Question } from '../components/Quiz'

const ID = 'breadboard'
const QUIZ: Question[] = [
  { text: 'Is a5 connected to f5?', opts: ['Yes, they are both in column 5', 'No, the channel splits the column'], right: 1, why: 'Nothing crosses the channel, so a–e and f–j are separate strips.' },
  { text: 'Both legs of a resistor are in column 8, rows a and d. What does it do?', opts: ['It limits the current as usual', 'Nothing: the strip joins its two legs'], right: 1, why: 'Current takes the metal strip and skips the resistor. The part is shorted out.' },
  { text: 'Why does a chip sit across the channel?', opts: ['So that its opposite pins aren’t joined', 'So that it stays cool'], right: 0, why: 'Each pin gets a strip of its own. On one side of the channel, facing pins would be connected together.' },
  { text: 'You connect 5 V to one hole of a + rail. Where else is 5 V now?', opts: ['Only in that hole', 'Along the whole rail', 'On both + rails'], right: 1, why: 'Each rail is one long strip. The rails on the two sides aren’t joined until you add a wire.' },
]

function parseHole(id: HoleId): { row: BbRow | RailId; col: number } {
  const rail = /^(top|bottom)([+-]):(\d+)$/.exec(id)
  if (rail) return { row: `${rail[1]}${rail[2]}` as RailId, col: parseInt(rail[3], 10) }
  return { row: id[0] as BbRow, col: parseInt(id.slice(1), 10) }
}

function key(row: BbRow | RailId, col: number) {
  return row.length === 1 ? `${row}${col}` : `${row}:${col}`
}

function describe(id: HoleId) {
  const { row, col } = parseHole(id)
  if (row.length > 1) return `${row.startsWith('top') ? 'Top' : 'Bottom'} ${row.endsWith('+') ? 'plus' : 'minus'} rail, hole ${col}`
  return `Hole ${row}${col}`
}

/** The name of the metal strip under a hole. Holes with the same name are joined. */
function strip(id: HoleId) {
  const { row, col } = parseHole(id)
  return row.length > 1 ? row : `${'abcde'.includes(row) ? 'upper' : 'lower'}${col}`
}

function spot(id: HoleId) {
  const { row, col } = parseHole(id)
  return row.length > 1 ? bbRail(row as RailId, col) : bbHole(row as BbRow, col)
}

function joined(id: HoleId) {
  const { row, col } = parseHole(id)
  return connectedTo(row, col).map(h => key(h.row, h.col))
}

export default function BreadboardLesson() {
  const [hole, setHole] = useState<HoleId | null>(null)
  const [legs, setLegs] = useState<HoleId[]>([])
  const [one, two] = legs
  const placed = !!two
  const shorted = placed && strip(one) === strip(two)
  const links = (a: string, b: string) => placed && [strip(one), strip(two)].sort().join() === [a, b].sort().join()
  const board = `-8 -8 ${BB_W + 16} ${BB_H + 16}`
  return <Lesson id={ID} goals={6} quiz={QUIZ} lead="A breadboard lets you build circuits by pushing parts into holes, with no soldering. The trick is knowing which holes are joined underneath.">
    <Prose>
      <h2>How the holes connect</h2>
      <ul>
        <li><strong>Columns of five.</strong> In each numbered column, holes a to e are joined by a metal strip under the board. So are f to j.</li>
        <li><strong>The channel.</strong> The gap down the middle splits every column. Nothing crosses it.</li>
        <li><strong>Power rails.</strong> The long rows along the edges, marked + and −, run the full length. Connect them to 5 V and GND once, and every part can reach power nearby.</li>
      </ul>
    </Prose>
    <TryIt lesson={ID} title="Trace the strips" goals={[
      ['Click a hole that’s joined to c12, but isn’t c12.', !!hole && hole !== 'c12' && strip(hole) === 'upper12'],
      ['Click a hole that’s joined to h20, but isn’t h20.', !!hole && hole !== 'h20' && strip(hole) === 'lower20'],
      ['Click any hole on a ground (−) rail.', !!hole?.includes('-:')],
    ]}>
      <p>Click a hole and everything connected to it lights up.</p>
      <svg viewBox={board} style={{ width: '100%', height: 'auto', display: 'block' }} role="group" aria-label="Breadboard: choose a hole">
        <Breadboard x={0} y={0} highlight={new Set(hole ? joined(hole) : [])} onHole={setHole} holeLabel={describe} />
      </svg>
      <p className="verdict" role="status">{hole ? `${describe(hole)} is joined to ${joined(hole).length - 1} other holes.` : 'No hole chosen yet.'}</p>
    </TryIt>
    <Prose>
      <h2>Placing a part</h2>
      <p>A part only does something if its legs land in <strong>different</strong> strips. If both are in the same strip, the metal underneath joins them and the current goes straight past the part. It’s the most common beginner mistake, so make it once here on purpose.</p>
    </Prose>
    <TryIt lesson={ID} first={3} title="Place a resistor" goals={[
      ['Short out the resistor: put both legs in one strip.', shorted],
      ['Use it to connect c5 to c9. The legs can go in any hole that’s joined to those.', links('upper5', 'upper9')],
      ['Use it to cross the channel, from the a–e half of column 20 to the f–j half.', links('upper20', 'lower20')],
    ]}>
      <p>Click one hole for each leg. A third click picks the resistor up and starts again.</p>
      <svg viewBox={board} style={{ width: '100%', height: 'auto', display: 'block' }} role="group" aria-label="Breadboard: place the resistor’s legs">
        <Breadboard x={0} y={0} highlight={new Set(legs.flatMap(joined))} onHole={id => setLegs(legs.length === 1 && id !== one ? [one, id] : [id])} holeLabel={id => `Leg in ${describe(id).toLowerCase()}`} />
        {placed && <g style={{ pointerEvents: 'none' }}><Resistor from={spot(one)} to={spot(two)} ohms={220} /></g>}
        {one && !two && <circle cx={spot(one).x} cy={spot(one).y} r="5" fill="var(--teal)" style={{ pointerEvents: 'none' }} />}
      </svg>
      <p className={`verdict ${shorted ? 'bad' : placed ? 'good' : ''}`} role="status">{!one ? 'The resistor isn’t on the board yet.'
        : !two ? `One leg is in ${describe(one).toLowerCase()}. Now place the other.`
        : shorted ? 'Shorted out. The strip joins both legs, so no current goes through the resistor.' : `The resistor links ${describe(one).toLowerCase()} to ${describe(two).toLowerCase()}.`}</p>
    </TryIt>
    <Prose>
      <p>Next, wire a whole circuit in <Link to="/projects/blink-led">Blink an LED</Link>, or practise on the <Link to="/workbench">workbench</Link>.</p>
    </Prose>
  </Lesson>
}
