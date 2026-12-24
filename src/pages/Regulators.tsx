import { useState } from 'react'
import { Link } from 'react-router-dom'
import Lesson from '../components/Lesson'
import { Metrics, Pick, Prose, Slide, TryIt } from '../components/LessonKit'
import { regulate } from '../sim/supply'
import type { Question } from '../components/Quiz'

const ID = 'regulators'
const QUIZ: Question[] = [
  { text: 'A linear regulator turns 9 V into 5 V at 0.5 A. How much heat does it make?', opts: ['2 W', '2.5 W', '4.5 W'], right: 0, why: '(9 − 5) × 0.5 = 2 W. That’s too hot for a small package without a heatsink.' },
  { text: 'What is the dropout voltage?', opts: ['The voltage where the chip burns out', 'The extra input voltage it needs above the output', 'The ripple on the output'], right: 1, why: 'A 7805 needs about 2 V extra, so at least 7 V in for 5 V out.' },
  { text: 'Which would you use to run a 5 V, 1 A robot from 12 V?', opts: ['A Zener diode', 'A linear regulator', 'A buck converter'], right: 2, why: 'A linear part would waste 7 W as heat. A buck converter wastes well under 1 W.' },
  { text: 'You have 3 V from two AA cells but need 5 V. What do you need?', opts: ['A buck converter', 'A boost converter', 'A linear regulator'], right: 1, why: 'Only a switching boost converter can raise a voltage. Linear and buck regulators can only lower it.' },
]

export default function Regulators() {
  const [kind, setKind] = useState<'linear' | 'buck'>('linear')
  const [input, setInput] = useState(9)
  const [load, setLoad] = useState(100)
  const r = regulate(kind, input, load)
  const out = r.output < 4.95
  const hot = r.chip > 125
  return <Lesson id={ID} goals={3} quiz={QUIZ} lead="A regulator takes a rough, changing voltage and gives your circuit a steady one. The two main kinds do it in very different ways, and one of them gets hot.">
    <Prose>
      <h2>Linear: burn off the extra</h2>
      <p>A <strong>linear regulator</strong> such as the 7805 acts like a resistor that adjusts itself. It’s cheap, quiet and needs only two capacitors. But the same current flows in and out, so every extra volt turns into heat.</p>
      <div className="formula">Heat = (V in − V out) × I</div>
      <h2>Switching: take only what you need</h2>
      <p>A <strong>buck converter</strong> flicks the input on and off thousands of times a second and smooths the pulses with an inductor. It draws less current from the input than it delivers, and it’s often around 90% efficient. The price is more parts and some electrical noise.</p>
    </Prose>
    <TryIt lesson={ID} title="Feel the heat" goals={[
      ['Drop the input until the linear regulator can’t hold 5 V.', kind === 'linear' && out],
      ['Overheat the linear regulator (over 125 °C).', kind === 'linear' && hot],
      ['Deliver 5 V at 500 mA from 12 V or more, with the chip under 60 °C.', !out && load === 500 && input >= 12 && r.chip < 60],
    ]}>
      <svg className="lab-diagram" viewBox="0 0 600 190" role="img" aria-label={`${input} volts at ${r.inputMilliamps.toFixed(0)} milliamps in, ${r.output.toFixed(1)} volts at ${load} milliamps out, chip at ${r.chip.toFixed(0)} degrees.`}>
        <path d="M40 85H225" stroke="#0b37c4" strokeWidth={4 + input * 1.3} /><path d="M375 85H560" stroke={out ? '#e5484d' : '#0c9a70'} strokeWidth={4 + r.output * 1.3} />
        <text x="130" y="55" textAnchor="middle">{input} V in</text><text x="130" y="125" textAnchor="middle">{r.inputMilliamps.toFixed(0)} mA</text>
        <text x="470" y="55" textAnchor="middle">{r.output.toFixed(1)} V out</text><text x="470" y="125" textAnchor="middle">{load} mA</text>
        <rect x="225" y="20" width="150" height="28" rx="5" fill="#a9afbf" />
        <circle cx="300" cy="34" r="7" fill="#f7f8fc" />
        <rect x="225" y="42" width="150" height="88" rx="6" fill={hot ? '#a3271c' : r.chip > 70 ? '#7a3d2a' : '#252840'} />
        <text x="300" y="82" textAnchor="middle" style={{ fill: 'white' }}>{kind === 'linear' ? '7805' : 'Buck'}</text><text x="300" y="108" textAnchor="middle" style={{ fill: 'white' }}>{Math.min(999, r.chip).toFixed(0)} °C</text>
        <path d="M250 130V168M300 130V168M350 130V168" stroke="#a9afbf" strokeWidth="7" />
      </svg>
      <div className="lab-controls">
        <Pick label="Regulator" value={kind} options={[['linear', 'Linear (7805)'], ['buck', 'Buck converter']] as const} onChange={setKind} />
        <Slide label="Input" value={input} min={5} max={15} unit="V" onChange={setInput} />
        <Slide label="Load" value={load} min={50} max={1000} step={50} unit="mA" onChange={setLoad} />
      </div>
      <Metrics items={[['Output', `${r.output.toFixed(1)} V`, out ? 'bad' : 'good'], ['Heat', `${r.heat.toFixed(2)} W`, hot ? 'bad' : undefined], ['Efficiency', `${Math.round(r.efficiency * 100)}%`]]} />
      <p className={`verdict${hot || out ? ' bad' : ''}`}>{hot ? 'Real regulators shut themselves down around this point. Add a heatsink, lower the input or switch to a buck converter.' : out ? 'Dropout: there isn’t enough input voltage left to regulate.' : 'Holding a steady 5 V.'}</p>
      <p className="lab-note">Assumes a bare TO-220 package in 25 °C air, warming by about 50 °C per watt, and a buck converter that is 90% efficient.</p>
    </TryIt>
    <Prose>
      <h2>Make a current budget</h2>
      <p>Before you choose a regulator, add up what everything draws, then leave a margin of about a third.</p>
      <div className="table-scroll"><table className="compare"><thead><tr><th>Part</th><th>Typical current at 5 V</th></tr></thead><tbody>
        <tr><th>Arduino Uno</th><td>About 45 mA</td></tr><tr><th>Each lit LED</th><td>5 to 20 mA</td></tr><tr><th>Small servo, moving</th><td>100 to 250 mA, and up to 700 mA if it jams</td></tr><tr><th>Raspberry Pi 4</th><td>600 mA idle, up to 3 A supply recommended</td></tr>
      </tbody></table></div>
      <div className="tip">Place the capacitors shown in the datasheet right next to the regulator’s pins. Without them, many regulators oscillate instead of settling.</div>
      <p>Compare both types on a real design in the <Link to="/projects/power-supply">5 V power supply</Link> project.</p>
    </Prose>
  </Lesson>
}
