import { useState } from 'react'
import { Link } from 'react-router-dom'
import Lesson from '../components/Lesson'
import { Metrics, Pick, Prose, TryIt } from '../components/LessonKit'
import Scope from '../components/Scope'
import { supply, type Rectifier } from '../sim/supply'
import type { Question } from '../components/Quiz'

const ID = 'rectifiers'
const QUIZ: Question[] = [
  { text: 'An AC supply is labelled 9 V. Roughly what is its peak voltage?', opts: ['9 V', '12.7 V', '18 V'], right: 1, why: 'AC is labelled with its RMS value. The peak is about 1.41 times higher.' },
  { text: 'How many diodes conduct at once in a bridge rectifier?', opts: ['One', 'Two', 'All four'], right: 1, why: 'Current goes out through one and back through another, so you lose two diode drops, about 1.4 V.' },
  { text: 'You double the smoothing capacitor. What happens to the ripple?', opts: ['It roughly halves', 'It roughly doubles', 'It disappears'], right: 0, why: 'Twice the stored charge means half the sag between peaks.' },
  { text: 'How do you get low-voltage AC to experiment with safely?', opts: ['Strip a mains cable', 'Use a sealed, certified low-voltage AC adapter'], right: 1, why: 'Never open or build the mains side yourself. The sealed adapter keeps it away from you.' },
]

export default function Rectifiers() {
  const [rectifier, setRectifier] = useState<Rectifier>('none')
  const [capacitance, setCapacitance] = useState(0)
  const [load, setLoad] = useState(100)
  const s = supply({ rectifier, capacitance, regulator: 'none', load })
  return <Lesson id={ID} goals={3} quiz={QUIZ} lead="Wall sockets supply current that reverses 50 or 60 times a second. Electronics needs it to flow one way at a steady voltage. Diodes and a capacitor do most of the work.">
    <Prose>
      <h2>AC in one minute</h2>
      <p><strong>DC</strong> pushes one way all the time, like a battery. <strong>AC</strong> swings positive, then negative, in a smooth wave. The number of full swings per second is the <strong>frequency</strong> in hertz: 50 Hz in Ireland and most of the world, 60 Hz in North America.</p>
      <p>Because the voltage is always moving, it’s labelled with its <strong>RMS</strong> value: the DC voltage that would heat a resistor just as much. The peaks go higher.</p>
      <div className="formula">V peak = V RMS × 1.414</div>
      <div className="tip danger">Mains voltage can kill. Everything here starts from a sealed adapter that outputs 9 V AC. Never build, open or probe the mains side.</div>
    </Prose>
    <TryIt lesson={ID} title="Straighten the wave" goals={[
      ['Use a single diode to remove the negative half.', rectifier === 'half'],
      ['Use a bridge to flip the negative half instead of wasting it.', rectifier === 'bridge'],
      ['Add a capacitor so the ripple is under 1 V at 100 mA.', rectifier !== 'none' && load === 100 && s.ripple < 1],
    ]}>
      <Scope min={-15} max={15} seconds={.04} label={`9 volt AC input and the output after ${rectifier === 'none' ? 'no rectifier' : rectifier === 'half' ? 'one diode' : 'a bridge rectifier'}. Output from ${s.raw.min.toFixed(1)} to ${s.raw.max.toFixed(1)} volts.`}
        traces={[{ label: 'AC in', color: '#9fb4e8', points: s.samples.map(p => ({ t: p.t, v: p.ac })) }, { label: 'Output', color: '#50efc7', points: s.samples.map(p => ({ t: p.t, v: p.raw })) }]} />
      <div className="lab-controls">
        <Pick label="Rectifier" value={rectifier} options={[['none', 'None'], ['half', 'One diode (half-wave)'], ['bridge', 'Four diodes (bridge)']] as const} onChange={v => { setRectifier(v); if (v === 'none') setCapacitance(0) }} />
        <label>Smoothing capacitor<select value={capacitance} disabled={rectifier === 'none'} onChange={e => setCapacitance(Number(e.target.value))}>
          {[0, 100, 470, 1000, 2200].map(c => <option key={c} value={c}>{c ? `${c} µF` : 'None'}</option>)}
        </select></label>
        <Pick label="Load" value={load} options={[[20, '20 mA'], [100, '100 mA'], [500, '500 mA']] as const} onChange={setLoad} />
      </div>
      <Metrics items={[['Highest', `${s.raw.max.toFixed(1)} V`], ['Lowest', `${s.raw.min.toFixed(1)} V`], ['Ripple', `${s.ripple.toFixed(2)} V`, s.ripple < 1 ? 'good' : undefined]]} />
      <p className="lab-note">{rectifier === 'none' ? 'Large smoothing capacitors have a + and a −, and AC would destroy them. Fit a rectifier first.' : 'The capacitor charges at each peak, then feeds the load until the next one. Heavier loads drain it faster, so the ripple grows.'}</p>
    </TryIt>
    <Prose>
      <h2>Choosing the capacitor</h2>
      <p>After a bridge, the peaks come at twice the AC frequency. A good first estimate for the ripple is:</p>
      <div className="formula">Ripple ≈ I ÷ (2 × f × C)</div>
      <p>At 100 mA, 50 Hz and 1000 µF that gives 0.1 ÷ (2 × 50 × 0.001) = 1 V. The real figure is a little lower because the capacitor isn’t discharging the whole time. Pick a voltage rating well above the peak: 25 V for this supply.</p>
      <p>Finish the job with a regulator in the <Link to="/projects/power-supply">5 V power supply</Link> project.</p>
    </Prose>
  </Lesson>
}
