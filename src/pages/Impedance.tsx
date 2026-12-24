import { useState } from 'react'
import { Link } from 'react-router-dom'
import Lesson from '../components/Lesson'
import { Metrics, Pick, Prose, TryIt } from '../components/LessonKit'
import Plot from '../components/Plot'
import { curve } from '../sim/curve'
import { capacitive, inductive, resonant, seriesZ } from '../sim/ac'
import type { Question } from '../components/Quiz'

const ID = 'impedance'
const QUIZ: Question[] = [
  { text: 'You raise the frequency. What happens to a capacitor’s impedance?', opts: ['It falls', 'It rises', 'It stays the same'], right: 0, why: 'X = 1 ÷ (2πfC). A bigger f makes X smaller, so fast signals pass easily.' },
  { text: 'What does a coil do to steady DC?', opts: ['Blocks it', 'Lets it through almost freely', 'Turns it into AC'], right: 1, why: 'DC has a frequency of zero, so the coil’s reactance 2πfL is zero too. Only the wire’s small resistance is left.' },
  { text: 'At resonance, a coil and capacitor in series look like…', opts: ['An open circuit', 'Just the resistance that’s left', 'A battery'], right: 1, why: 'Their reactances are equal and opposite, so they cancel.' },
]
const R = 10, L = .01, C = 1e-6
const F0 = resonant(L, C)
type Part = 'r' | 'c' | 'l' | 'lc'
const Z: Record<Part, (f: number) => number> = { r: () => 100, c: f => capacitive(f, C), l: f => inductive(f, L), lc: f => seriesZ(f, R, L, C) }
// The slider moves in equal ratios: 10 Hz to 20 kHz.
const toHz = (n: number) => { const f = 10 * 2000 ** (n / 200); return f < 100 ? Math.round(f) : Math.round(f / 10) * 10 }

export default function Impedance() {
  const [part, setPart] = useState<Part>('r')
  const [n, setN] = useState(60)
  const f = toHz(n)
  const z = Z[part](f)
  const log = (v: number) => Math.log10(Math.max(1, v))
  return <Lesson id={ID} goals={4} quiz={QUIZ} lead="A resistor treats every signal the same. Coils and capacitors don’t. How much they resist depends on the frequency, and that’s how circuits tell bass from treble or one radio station from another.">
    <Prose>
      <h2>Resistance that depends on speed</h2>
      <p><strong>Reactance</strong> (X) is the opposition a coil or capacitor gives to AC. <strong>Impedance</strong> (Z) is the total: resistance and reactance together. Both are in ohms, and Ohm’s law still works: I = V ÷ Z.</p>
      <div className="formula">Coil: X = 2π × f × L<br />Capacitor: X = 1 ÷ (2π × f × C)</div>
      <p>The two act in opposite directions, so in series they subtract instead of adding.</p>
    </Prose>
    <TryIt lesson={ID} title="Sweep the frequency" goals={[
      ['Get the capacitor’s impedance below 50 Ω.', part === 'c' && z < 50],
      ['Get the coil’s impedance above 500 Ω.', part === 'l' && z > 500],
      ['Show that a resistor doesn’t care: check it above 10 kHz.', part === 'r' && f > 10_000],
      ['Put the coil and capacitor in series and find the frequency where the impedance is lowest.', part === 'lc' && z < 15],
    ]}>
      <Plot x={[1, Math.log10(20000)]} y={[0, 4]} xTicks={[[1, '10'], [2, '100'], [3, '1k'], [4, '10k Hz']]} yTicks={[[0, '1'], [1, '10'], [2, '100'], [3, '1k'], [4, '10k']]}
        label={`Impedance against frequency. At ${f} hertz it is ${z.toFixed(0)} ohms.`}
        lines={[{ label: 'Impedance (Ω)', color: '#50efc7', points: curve(1, Math.log10(20000), e => log(Z[part](10 ** e)), 300) }]}>
        {(sx, sy) => <circle cx={sx(Math.log10(f))} cy={sy(log(z))} r="8" fill="#fbbe68" stroke="#10131f" strokeWidth="2.5" />}
      </Plot>
      <div className="lab-controls">
        <Pick label="Part" value={part} options={[['r', 'Resistor, 100 Ω'], ['c', 'Capacitor, 1 µF'], ['l', 'Coil, 10 mH'], ['lc', 'Coil + capacitor + 10 Ω']] as const} onChange={setPart} />
        <label className="slide"><span>Frequency <output>{f >= 1000 ? `${(f / 1000).toFixed(2)} kHz` : `${f} Hz`}</output></span>
          <input type="range" aria-label="Frequency" aria-valuetext={`${f} Hz`} min={0} max={200} value={n} onChange={e => setN(Number(e.target.value))} /></label>
      </div>
      <Metrics items={[['Impedance', z >= 1000 ? `${(z / 1000).toFixed(1)} kΩ` : `${z.toFixed(0)} Ω`], ['Current from 1 V', `${(1000 / z).toFixed(1)} mA`], ['Resonance', part === 'lc' ? `${F0.toFixed(0)} Hz` : 'None']]} />
      <p className="lab-note">Both scales go up in tens, so a straight sloping line means that one quantity is proportional to the other, or to 1 divided by it.</p>
    </TryIt>
    <Prose>
      <h2>Resonance</h2>
      <p>At one special frequency the coil and the capacitor have equal reactance and cancel. Energy sloshes between the coil’s magnetic field and the capacitor’s electric field, like a child on a swing. Small pushes at the right moment build up a big swing.</p>
      <div className="formula">f₀ = 1 ÷ (2π × √(L × C))</div>
      <h2>Using it</h2>
      <ul>
        <li>A capacitor in series with a small speaker keeps out the bass that would damage it.</li>
        <li>The 100 nF capacitor beside every chip is a short cut to ground for fast noise, and invisible to DC.</li>
        <li>An 8 Ω speaker is only 8 Ω for AC. Measured with a multimeter it reads about 6 Ω.</li>
        <li>In the <Link to="/projects/radio-tuner">radio tuner</Link> project you tune a coil and capacitor to a station.</li>
      </ul>
    </Prose>
  </Lesson>
}
