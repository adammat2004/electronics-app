import { useState } from 'react'
import { Link } from 'react-router-dom'
import Lesson from '../components/Lesson'
import { Metrics, Pick, Prose, Slide, TryIt } from '../components/LessonKit'
import Plot from '../components/Plot'
import { timer555, trace555 } from '../sim/timer555'
import type { Question } from '../components/Quiz'

const ID = 'timer-555'
const QUIZ: Question[] = [
  { text: 'At which capacitor voltages does a 555 on 9 V flip its output?', opts: ['0 V and 9 V', '3 V and 6 V', '4.5 V only'], right: 1, why: 'It switches at one third and two thirds of the supply.' },
  { text: 'You double the capacitor. What happens to the frequency?', opts: ['It halves', 'It doubles', 'It doesn’t change'], right: 0, why: 'Twice the capacitance takes twice as long to fill and drain.' },
  { text: 'Which job suits a 555 better than an Arduino?', opts: ['A web server', 'A light that blinks for years, with no code', 'A weather station'], right: 1, why: 'It costs a few cents, needs no program and is hard to break.' },
]
const CAPS = [[100, '100 µF'], [10, '10 µF'], [1, '1 µF'], [.1, '100 nF']] as const

export default function Timer555Lesson() {
  const [ra, setRa] = useState(10)
  const [rb, setRb] = useState(10)
  const [uF, setUF] = useState(100)
  const t = { ra: ra * 1000, rb: rb * 1000, c: uF * 1e-6 }
  const m = timer555(t)
  const seconds = m.period * 3.2
  const points = trace555(t, seconds)
  const time = (s: number) => s >= 1 ? `${s.toFixed(1)} s` : s >= .001 ? `${(s * 1000).toFixed(s < .01 ? 1 : 0)} ms` : `${(s * 1e6).toFixed(0)} µs`
  return <Lesson id={ID} goals={3} quiz={QUIZ} lead="The 555 has been blinking lights and buzzing buzzers since 1972. It’s a complete timer in one chip, controlled by two resistors and a capacitor.">
    <Prose>
      <h2>Fill, drain, repeat</h2>
      <p>Inside are two comparators, a latch and a transistor. The capacitor charges through RA and RB. When it reaches <strong>two thirds</strong> of the supply, the latch flips and the transistor starts draining it through RB. At <strong>one third</strong> the latch flips back. The output pin follows the latch.</p>
      <div className="formula">f = 1.44 ÷ ((RA + 2 × RB) × C)<br />HIGH for 0.693 × (RA + RB) × C<br />LOW for 0.693 × RB × C</div>
    </Prose>
    <TryIt lesson={ID} title="Set the rhythm" goals={[
      ['Blink about once a second: 0.9 to 1.1 Hz.', m.hz >= .9 && m.hz <= 1.1],
      ['Make a tone you could hear, above 200 Hz.', m.hz > 200],
      ['Keep the output HIGH for more than 80% of the time.', m.duty > .8],
    ]}>
      <Plot x={[0, seconds]} y={[0, 9]} xTicks={[[0, '0'], [seconds / 2, time(seconds / 2)], [seconds, time(seconds)]]} yTicks={[[0, '0 V'], [3, '3 V'], [6, '6 V'], [9, '9 V']]}
        label={`Capacitor swinging between 3 and 6 volts. Output at ${m.hz.toFixed(2)} hertz, high for ${(m.duty * 100).toFixed(0)}% of the time.`}
        lines={[{ label: 'Output', color: '#fbbe68', points: points.map(p => [p.t, p.out]) }, { label: 'Capacitor', color: '#50efc7', points: points.map(p => [p.t, p.cap]) }]} />
      <div className="lab-controls">
        <Slide label="RA" value={ra} min={1} max={100} unit="kΩ" onChange={setRa} />
        <Slide label="RB" value={rb} min={1} max={100} unit="kΩ" onChange={setRb} />
        <Pick label="Capacitor" value={uF} options={CAPS} onChange={setUF} />
      </div>
      <Metrics items={[['Frequency', m.hz < 100 ? `${m.hz.toFixed(2)} Hz` : `${m.hz.toFixed(0)} Hz`], ['HIGH / LOW', `${time(m.high)} / ${time(m.low)}`], ['HIGH share', `${(m.duty * 100).toFixed(0)}%`]]} />
      <p className="lab-note">In this circuit the output is always HIGH for more than half the time, because the capacitor fills through both resistors and drains through one.</p>
    </TryIt>
    <Prose>
      <h2>One pulse at a time</h2>
      <p>Wired as a <strong>one-shot</strong>, the 555 waits for a trigger, gives a single pulse and stops. The pulse lasts 1.1 × R × C. That makes a stairwell light that switches itself off, or a clean pulse from a bouncing button.</p>
      <h2>Practical notes</h2>
      <ul>
        <li>Keep RA at 1 kΩ or more. Pin 7 connects it straight to ground on every cycle.</li>
        <li>An NE555 needs 4.5 to 16 V. For batteries or 3.3 V, use a CMOS version such as the TLC555.</li>
        <li>It gulps current each time it switches. Put 100 nF and 10 µF across its supply pins.</li>
        <li>For exact time, use a crystal. Resistors and capacitors drift by a few percent.</li>
      </ul>
      <p>Build one in the <Link to="/projects/metronome">metronome</Link>.</p>
    </Prose>
  </Lesson>
}
