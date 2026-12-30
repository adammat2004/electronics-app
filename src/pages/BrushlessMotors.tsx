import { useState } from 'react'
import Lesson from '../components/Lesson'
import { Metrics, Pick, Prose, Slide, TryIt } from '../components/LessonKit'
import type { Question } from '../components/Quiz'

const ID = 'brushless-motors'
const QUIZ: Question[] = [
  { text: 'What does the switching in a brushless motor, if there are no brushes?', opts: ['Electronics: six transistors', 'The magnet', 'Nothing, it runs on AC mains'], right: 0, why: 'They make three half-bridges, one for each wire. You’ve seen two of them make an H-bridge.' },
  { text: 'The motor turns the wrong way. What do you do?', opts: ['Swap the battery wires', 'Swap any two of its three wires', 'Buy another motor'], right: 1, why: 'That reverses the order of the coils. Swapping the battery wires would destroy the controller.' },
  { text: 'A 1,000 KV motor on an 11 V battery spins with no propeller at about…', opts: ['1,000 rpm', '11,000 rpm', '110 rpm'], right: 1, why: 'KV means rpm for each volt, so 1,000 × 11.' },
]
const STATES = [['A', 'B'], ['A', 'C'], ['B', 'C'], ['B', 'A'], ['C', 'A'], ['C', 'B']] as const
const COILS = { A: 90, B: 210, C: 330 } as const
/** Each state pulls the magnet to an angle 60° further on than the one before it. */
const aim = (state: number) => state * 60

export default function BrushlessMotors() {
  const [at, setAt] = useState(0)
  const [moves, setMoves] = useState<number[]>([])
  const [message, setMessage] = useState('The magnet is held by coils A and B.')
  const [kv, setKv] = useState(2300)
  const [cells, setCells] = useState(2)
  const [throttle, setThrottle] = useState(100)
  const energise = (state: number) => {
    const ahead = ((state - at % 6) % 6 + 6) % 6
    if (!ahead) return setMessage('It’s already there. Choose the next pair.')
    if (ahead === 1 || ahead === 5) {
      const by = ahead === 1 ? 1 : -1
      setAt(v => v + by + 6)
      setMoves(m => [...m, by])
      return setMessage(by > 0 ? 'It follows the pull, one step forwards.' : 'It follows the pull, one step backwards.')
    }
    setMoves([])
    setMessage(ahead === 3 ? 'The pull is exactly opposite. The magnet shakes and stays where it is.' : 'You skipped a step. The magnet jerks and loses its place.')
  }
  const now = STATES[at % 6], turn = (by: number) => moves.length >= 6 && moves.slice(-6).every(m => m === by)
  const volts = cells * 3.7 * throttle / 100, rpm = kv * volts * .75
  return <Lesson id={ID} goals={5} quiz={QUIZ} lead="Drones, electric scooters and quiet fans all use motors with nothing touching inside. The magnets spin, the coils stand still, and a small computer decides which coil pulls next.">
    <Prose>
      <h2>Turn the motor inside out</h2>
      <p>In an ordinary DC motor, springy contacts called brushes switch the coils as it spins. They spark, wear out and waste power. A <strong>brushless</strong> motor puts the magnet on the shaft and the coils around it, and does the switching with transistors.</p>
      <p>It has three wires: A, B and C. At any moment current goes in through one and out through another, and the third rests. That gives six combinations, and stepping through them pulls the magnet round.</p>
    </Prose>
    <TryIt lesson={ID} title="Be the controller" goals={[
      ['Find the pair that pulls the magnet one step forwards from A to B.', moves.at(-1) === 1],
      ['Take it once round: six steps forwards without losing it.', turn(1)],
      ['Now bring it back: six steps the other way.', turn(-1)],
    ]}>
      <svg className="lab-diagram" viewBox="0 0 560 250" role="img" aria-label={`Three coils around a magnet. Current flows in through ${now[0]} and out through ${now[1]}. The magnet points to ${aim(at % 6)} degrees.`}>
        {(Object.entries(COILS) as ['A' | 'B' | 'C', number][]).map(([name, deg]) => {
          const cx = 280 + 88 * Math.cos(deg * Math.PI / 180), cy = 125 - 88 * Math.sin(deg * Math.PI / 180)
          const role = now[0] === name ? 'in' : now[1] === name ? 'out' : ''
          return <g key={name}><circle cx={cx} cy={cy} r="28" fill={role === 'in' ? '#c93a2b' : role === 'out' ? '#0b37c4' : '#e4e7ee'} stroke="#59617a" strokeWidth="1.5" />
            <text x={cx} y={cy + 6} textAnchor="middle" style={role ? { fill: '#fff' } : undefined}>{name}</text>
            {role && <text x={cx + (name === 'B' ? -44 : 44)} y={cy + 6} textAnchor={name === 'B' ? 'end' : 'start'} className="small">{role === 'in' ? 'current in' : 'current out'}</text>}</g>
        })}
        <g transform={`rotate(${30 - aim(at % 6)} 280 125)`}><rect x="268" y="80" width="24" height="45" fill="#0b37c4" /><rect x="268" y="125" width="24" height="45" fill="#c93a2b" /><path d="M280 66l-9 14h18z" fill="#22283a" /></g>
      </svg>
      <div className="choice-row" role="group" aria-label="Current in and out">{STATES.map(([a, b], i) => <button key={a + b} type="button" aria-pressed={i === at % 6} onClick={() => energise(i)}>{a} to {b}</button>)}</div>
      <p className="lab-note" role="status">{message} {moves.length > 0 && `${moves.length} good ${moves.length === 1 ? 'step' : 'steps'} in a row.`}</p>
    </TryIt>
    <Prose>
      <h2>Knowing when to switch</h2>
      <p>A stepper just steps and hopes. A brushless motor has to switch at the right moment, thousands of times a second, or it stalls. So its controller needs to know where the magnet is. Some motors have magnetic sensors for that. Others watch the resting wire, where the passing magnet creates a small voltage.</p>
      <p>The controller that does all this is called an <strong>ESC</strong>, short for electronic speed controller. You send it the same pulses as a servo: 1 ms for stop and 2 ms for full speed.</p>
      <h2>Choosing one</h2>
      <p>A motor’s <strong>KV</strong> isn’t kilovolts. It’s how many turns a minute it makes for each volt. High KV suits small, fast propellers, and low KV suits big, slow ones, which are more efficient.</p>
    </Prose>
    <TryIt lesson={ID} first={3} title="Match the motor to the propeller" goals={[
      ['A 5-inch racing propeller wants 24,000 rpm or more at full throttle.', rpm >= 24000 && throttle === 100],
      ['A 10-inch camera drone wants 7,000 to 8,500 rpm at full throttle, on 3 cells.', rpm >= 7000 && rpm <= 8500 && throttle === 100 && cells === 3],
    ]}>
      <div className="lab-controls">
        <Pick label="Motor" value={kv} options={[[920, '920 KV'], [1400, '1,400 KV'], [2300, '2,300 KV']] as const} onChange={setKv} />
        <Pick label="Battery" value={cells} options={[[2, '2 cells, 7.4 V'], [3, '3 cells, 11.1 V'], [4, '4 cells, 14.8 V']] as const} onChange={setCells} />
        <Slide label="Throttle" value={throttle} min={10} max={100} step={10} unit="%" onChange={setThrottle} />
      </div>
      <Metrics items={[['Average voltage', `${volts.toFixed(1)} V`], ['Free speed', `${Math.round(kv * volts).toLocaleString('en')} rpm`], ['With a propeller', `${Math.round(rpm).toLocaleString('en')} rpm`]]} />
      <p className="lab-note">A propeller slows the motor to roughly three quarters of its free speed.</p>
    </TryIt>
    <Prose>
      <p className="danger">Take the propellers off whenever you test on a desk. A small one at 20,000 rpm cuts like a saw, and motors do start by surprise.</p>
    </Prose>
  </Lesson>
}
