import { useState } from 'react'
import { Link } from 'react-router-dom'
import Lesson from '../components/Lesson'
import { Metrics, Pick, Prose, TryIt } from '../components/LessonKit'
import Plot from '../components/Plot'
import { curve } from '../sim/curve'
import { coilCurrent } from '../sim/ac'
import type { Question } from '../components/Quiz'

const ID = 'inductors'
const QUIZ: Question[] = [
  { text: 'What does an inductor resist?', opts: ['Any current', 'A change in current', 'Only DC'], right: 1, why: 'Steady current flows easily. The coil only pushes back while the current is changing.' },
  { text: 'You switch off a relay coil and there’s no diode. What happens?', opts: ['Nothing', 'The voltage across it jumps, often past 100 V', 'It stays on'], right: 1, why: 'The coil tries to keep its current flowing and raises the voltage until it finds a way, such as through your transistor.' },
  { text: 'A flyback diode sits across the coil. When does it conduct?', opts: ['All the time', 'Only just after switch-off', 'Only at switch-on'], right: 1, why: 'It faces backwards during normal use. At switch-off the voltage reverses, and the diode gives the current a safe loop.' },
]
const V = 5, R = 50

export default function Inductors() {
  const [mH, setMH] = useState(20)
  const [on, setOn] = useState(false)
  const [diode, setDiode] = useState(false)
  const [seen, setSeen] = useState({ spike: false, safe: false, slow: false })
  const L = mH / 1000, tau = L / R
  const full = V / R * 1000
  const flip = () => {
    if (on) setSeen({ ...seen, spike: seen.spike || !diode, safe: seen.safe || diode })
    setOn(!on)
  }
  return <Lesson id={ID} goals={4} quiz={QUIZ} lead="An inductor is a coil of wire. It stores energy in a magnetic field, and it hates sudden change. Motors, relays, transformers and power supplies all depend on that.">
    <Prose>
      <h2>A heavy flywheel for current</h2>
      <p>Current through a coil makes a magnetic field. Building that field takes energy, so the current can’t jump up at once. Taking the field away gives the energy back, so the current can’t stop at once either. A heavy flywheel behaves the same way: slow to start and slow to stop.</p>
      <p><strong>Inductance</strong> measures how strong the effect is. The unit is the henry (H). Small power-supply coils are measured in microhenries (µH), and relay coils reach hundreds of millihenries (mH).</p>
      <div className="formula">V = L × (change in current ÷ time taken) &nbsp;&nbsp; τ = L ÷ R</div>
    </Prose>
    <TryIt lesson={ID} title="Switch a coil on and off" goals={[
      ['Switch the coil on and watch the current climb.', on],
      ['Make it climb slowly: get the time constant above 8 ms and switch it on.', on && tau >= .008],
      ['Switch the coil off with no diode fitted and see the voltage spike.', seen.spike],
      ['Fit the diode, then switch on and off again.', seen.safe],
    ]}>
      <Plot x={[0, 40]} y={[0, 110]} xTicks={[[0, '0'], [10, '10'], [20, '20'], [30, '30'], [40, '40 ms']]} yTicks={[[0, '0'], [50, '50'], [100, '100']]}
        label={on ? `Current rises towards ${full} milliamps with a time constant of ${(tau * 1000).toFixed(1)} milliseconds.` : diode ? 'Current fades away gently through the diode.' : 'Current stops at once.'}
        lines={[{ label: 'Coil current (mA)', color: '#50efc7', points: curve(0, 40, t => on ? coilCurrent(V, R, L, t / 1000) * 1000 : diode ? full * Math.exp(-t / 1000 / tau) : t < .4 ? full * (1 - t / .4) : 0) }]} />
      <div className="lab-controls">
        <Pick label="Coil" value={mH} options={[[20, '20 mH'], [100, '100 mH'], [500, '500 mH']] as const} onChange={setMH} />
        <label className="inline"><input type="checkbox" checked={diode} disabled={on} onChange={e => setDiode(e.target.checked)} />Flyback diode</label>
        <button type="button" className="btn btn-primary" onClick={flip}>{on ? 'Switch off' : 'Switch on'}</button>
      </div>
      <Metrics items={[['Time constant', `${(tau * 1000).toFixed(1)} ms`], ['Final current', `${full} mA`], ['Peak at the switch', on || (!seen.spike && !seen.safe) ? '5 V' : diode ? '5.7 V' : 'Over 100 V', on ? undefined : diode ? 'good' : seen.spike ? 'bad' : undefined]]} />
      <p className="lab-note">{on ? 'After about five time constants the current settles at V ÷ R, and the coil acts like plain wire.' : !diode && seen.spike ? 'The current had nowhere to go, so the voltage shot up until it sparked across the switch. A transistor in its place would be destroyed.' : 'A 5 V supply and a coil with 50 Ω of resistance.'}</p>
    </TryIt>
    <Prose>
      <h2>What coils are for</h2>
      <ul>
        <li><strong>Making things move:</strong> motors, relays and solenoids use the magnetic field.</li>
        <li><strong>Changing voltage:</strong> a buck converter pumps energy into a coil and lets it out at a lower voltage. See <Link to="/theory/regulators">Voltage regulators</Link>.</li>
        <li><strong>Blocking noise:</strong> the lump on a laptop cable is a ferrite bead. It lets the DC through and blocks fast interference.</li>
        <li><strong>Tuning:</strong> with a capacitor, a coil picks out one frequency. Try it in the <Link to="/projects/radio-tuner">radio tuner</Link>.</li>
      </ul>
      <div className="tip">Fit a flyback diode across every motor, relay or solenoid you switch, with its stripe towards +.</div>
    </Prose>
  </Lesson>
}
