import { useState } from 'react'
import Lesson from '../components/Lesson'
import { Field, Metrics, Pick, Prose, TryIt } from '../components/LessonKit'
import Traces from '../components/Traces'
import type { Question } from '../components/Quiz'

const ID = 'wheel-encoders'
const QUIZ: Question[] = [
  { text: 'Why does an encoder have two sensors, A and B?', opts: ['One is a spare', 'To tell which way the wheel turns', 'To count twice as fast'], right: 1, why: 'They’re a quarter of a slot apart, so the order in which they change gives the direction.' },
  { text: 'Your robot’s encoder says it drove 1 metre, but it’s still against the wall. What happened?', opts: ['The wheels slipped', 'The encoder is broken', 'The battery is flat'], right: 0, why: 'An encoder measures the wheel and not the floor. If the wheel spins on the spot, it can’t tell.' },
  { text: 'How should a sketch count fast encoder pulses?', opts: ['With digitalRead() in loop()', 'With an interrupt', 'With delay()'], right: 1, why: 'loop() may be busy when a pulse comes. An interrupt never misses one.' },
]
/** One step of the wheel is a quarter of a slot. A leads B when it turns forwards. */
const A = [0, 1, 1, 0], B = [0, 0, 1, 1]
const SLOTS = 90

export default function WheelEncoders() {
  const [moves, setMoves] = useState<number[]>([])
  const [ticks, setTicks] = useState('360')
  const [wheel, setWheel] = useState(65)
  const at = (k: number) => ((moves.slice(0, k).reduce((a, b) => a + b, 0) % 4) + 4) % 4
  const count = moves.reduce((a, b) => a + b, 0), last = moves.slice(-6)
  const steps = (sensor: number[]) => [...moves.map((_, k) => [k, sensor[at(k)]] as [number, number]), [moves.length, sensor[at(moves.length)]] as [number, number]]
  const turn = (by: number) => setMoves(m => m.length >= 24 ? [by] : [...m, by])
  const n = Number(ticks) || 0, metres = n / 360 * Math.PI * wheel / 1000
  return <Lesson id={ID} goals={5} quiz={QUIZ} lead="Tell two motors to run at the same speed and they won’t. Batteries sag, gears differ, carpets drag. An encoder tells you what the wheel really did, so your code can do something about it.">
    <Prose>
      <h2>Count the slots</h2>
      <p>An <strong>encoder</strong> is a disc with slots, or a ring of little magnets, on the motor’s shaft. A sensor beside it goes HIGH and LOW as they pass. Count the changes and you know how far the wheel has turned.</p>
      <p>One sensor can’t tell forwards from backwards, because both look the same. So there are two, <strong>A</strong> and <strong>B</strong>, set a quarter of a slot apart. Whichever changes first gives away the direction. This is called <strong>quadrature</strong>.</p>
    </Prose>
    <TryIt lesson={ID} title="Which way is it turning?" goals={[
      ['Turn the wheel forwards by at least 6 steps. A rises before B.', last.length === 6 && last.every(m => m === 1)],
      ['Turn it back by at least 6 steps, and watch B go first.', last.length === 6 && last.every(m => m === -1)],
    ]}>
      <Traces rows={[{ label: 'Sensor A', steps: steps(A) }, { label: 'Sensor B', color: '#fbbe68', steps: steps(B) }]} end={25} ticks={[[0, ''], [25, 'each step is a quarter slot']]} label={`Sensor A is ${A[at(moves.length)] ? 'high' : 'low'} and sensor B is ${B[at(moves.length)] ? 'high' : 'low'}. The count is ${count}.`} />
      <div className="lab-controls"><button type="button" className="btn btn-ghost" onClick={() => turn(-1)}>◀ Turn back</button><button type="button" className="btn btn-ghost" onClick={() => turn(1)}>Turn forwards ▶</button></div>
      <Metrics items={[['Count', String(count)], ['A', A[at(moves.length)] ? 'HIGH' : 'LOW'], ['B', B[at(moves.length)] ? 'HIGH' : 'LOW']]} />
      <p className="lab-note">When A changes, compare it with B. If they differ, add one. If they’re the same, take one away.</p>
    </TryIt>
    <Prose>
      <h2>From ticks to metres</h2>
      <p>Each full turn moves the robot by the wheel’s <strong>circumference</strong>, which is π × its diameter:</p>
      <div className="formula">distance = ticks ÷ ticks per turn × π × diameter</div>
      <p>Speed is the same sum with time in it: count the ticks in a tenth of a second and multiply by ten.</p>
    </Prose>
    <TryIt lesson={ID} first={2} title="Drive exactly one metre" goals={[
      ['How many ticks make 1 metre with the 65 mm wheel? Get within 1 cm.', wheel === 65 && Math.abs(metres - 1) <= .01],
      ['The tyres wear down to 62 mm. Keep your number, and see how far short the robot stops.', wheel === 62 && metres > .9 && metres < .975],
      ['Correct the number of ticks for the worn wheel.', wheel === 62 && Math.abs(metres - 1) <= .01],
    ]}>
      <div className="lab-controls">
        <Field label="Ticks to count" value={ticks} onChange={setTicks} />
        <Pick label="Wheel diameter" value={wheel} options={[[65, '65 mm, new'], [62, '62 mm, worn']] as const} onChange={setWheel} />
      </div>
      <Metrics items={[['Turns', (n / 360).toFixed(2)], ['Circumference', `${(Math.PI * wheel).toFixed(0)} mm`], ['Distance', `${metres.toFixed(3)} m`, Math.abs(metres - 1) <= .01 ? 'good' : undefined]]} />
      <p className="lab-note">This encoder has {SLOTS} slots and counts 4 changes for each, so one turn is 360 ticks.</p>
    </TryIt>
    <Prose>
      <h2>In a sketch</h2>
      <pre className="http">{`volatile long ticks = 0;\n\nvoid onChangeA() {\n  if (digitalRead(PIN_A) != digitalRead(PIN_B)) ticks++;\n  else ticks--;\n}\n\nvoid setup() {\n  attachInterrupt(digitalPinToInterrupt(PIN_A), onChangeA, CHANGE);\n}`}</pre>
      <p>Working out a position by adding up small movements is called <strong>odometry</strong>. Every small error stays in the total, so it slowly drifts away from the truth. Robots correct it now and then with something they can see, such as a line, a wall or GPS.</p>
    </Prose>
  </Lesson>
}
