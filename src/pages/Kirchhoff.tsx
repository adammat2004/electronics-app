import { useState } from 'react'
import { Link } from 'react-router-dom'
import Lesson from '../components/Lesson'
import { Metrics, Pick, Prose, Slide, TryIt } from '../components/LessonKit'
import { ohmsOptions, ohmsText } from '../content/format'
import { Dot, Sym, Wire } from '../components/Symbols'
import { junction } from '../sim/analysis'
import type { Question } from '../components/Quiz'

const ID = 'kirchhoff'
const VALUES = ohmsOptions([220, 470, 1000, 2200, 4700])
const QUIZ: Question[] = [
  { text: '12 mA flows into a junction. One branch takes 5 mA. How much flows in the other?', opts: ['17 mA', '12 mA', '7 mA'], right: 2, why: 'What goes in must come out: 12 − 5 = 7 mA.' },
  { text: 'A 9 V battery feeds a resistor and an LED in one loop. The LED drops 2 V. What is across the resistor?', opts: ['7 V', '9 V', '11 V'], right: 0, why: 'The drops around the loop add up to the battery: 9 = 2 + 7.' },
  { text: 'Your calculated current comes out as −3 mA. What does that mean?', opts: ['You must have made a mistake', 'It flows opposite to the arrow you drew', 'The battery is flat'], right: 1, why: 'Direction is a guess when you start. A minus sign only tells you to flip the arrow.' },
  { text: 'Two resistors hang from the same junction down to ground. What do they share?', opts: ['The same current', 'The same voltage'], right: 1, why: 'Both sit between the same two nets, so the voltage across each is identical.' },
]

export default function Kirchhoff() {
  const [volts, setVolts] = useState(9)
  const [r1, setR1] = useState(1000)
  const [r2, setR2] = useState(2200)
  const [r3, setR3] = useState(4700)
  const { node, v1, i1, i2, i3 } = junction(volts, r1, r2, r3)
  return <Lesson id={ID} goals={3} quiz={QUIZ} lead="Ohm’s law handles one part at a time. Kirchhoff’s two laws tie the parts together, so you can solve a circuit you’ve never seen before.">
    <Prose>
      <h2>Two rules</h2>
      <p><strong>The current law.</strong> Charge can’t pile up at a junction. All the current flowing in equals all the current flowing out.</p>
      <div className="formula">I₁ = I₂ + I₃</div>
      <p><strong>The voltage law.</strong> Walk around any closed loop and you end at the voltage you started from. The rises (batteries) equal the drops (everything else).</p>
      <div className="formula">V supply = V₁ + V₂</div>
    </Prose>
    <TryIt lesson={ID} title="Watch both laws hold" goals={[
      ['Make I₂ and I₃ exactly equal.', r2 === r3],
      ['Get more than half the supply voltage across R₁.', v1 > volts / 2],
      ['Push more than 15 mA out of the supply.', i1 > 15],
    ]}>
      <svg className="lab-diagram" viewBox="0 0 640 325" role="img" aria-label={`${volts} volt supply through R1, ${ohmsText(r1)}, to a junction at ${node.toFixed(2)} volts. R2 carries ${i2.toFixed(2)} and R3 carries ${i3.toFixed(2)} milliamps.`}>
        <Wire mA={i1} d="M100 120V60H180" /><Wire mA={i1} d="M260 60H380" />
        <Wire mA={i2} d="M380 60V120" /><Wire mA={i3} d="M380 60H540V120" />
        <Wire mA={i2} d="M380 200V270" /><Wire mA={i3} d="M540 200V270H380" /><Wire mA={i1} d="M380 270H100V200" />
        <Sym kind="battery" x={100} y={160} rot={90} /><Sym kind="resistor" x={220} y={60} /><Sym kind="resistor" x={380} y={160} rot={90} /><Sym kind="resistor" x={540} y={160} rot={90} />
        <Dot x={380} y={60} /><Dot x={380} y={270} />
        <text x="72" y="165" textAnchor="end">{volts} V</text>
        <text x="220" y="36" textAnchor="middle">R₁ {ohmsText(r1)}</text><text x="220" y="96" textAnchor="middle">{v1.toFixed(2)} V drop</text>
        <text x="354" y="157" textAnchor="end">R₂ {ohmsText(r2)}</text><text x="354" y="178" textAnchor="end">{i2.toFixed(2)} mA</text>
        <text x="514" y="157" textAnchor="end">R₃ {ohmsText(r3)}</text><text x="514" y="178" textAnchor="end">{i3.toFixed(2)} mA</text>
        <text x="380" y="38" textAnchor="middle" style={{ fill: '#082b9c' }}>Junction {node.toFixed(2)} V</text>
        <text x="240" y="298" textAnchor="middle">Ground, 0 V</text>
      </svg>
      <div className="lab-controls">
        <Slide label="Supply" value={volts} min={3} max={12} unit="V" onChange={setVolts} />
        <Pick label="R₁" value={r1} options={VALUES} onChange={setR1} />
        <Pick label="R₂" value={r2} options={VALUES} onChange={setR2} />
        <Pick label="R₃" value={r3} options={VALUES} onChange={setR3} />
      </div>
      <Metrics items={[
        ['Current in: I₁', `${i1.toFixed(2)} mA`],
        ['Current out: I₂ + I₃', `${(i2 + i3).toFixed(2)} mA`],
        ['Drops: V₁ + V₂', `${(v1 + node).toFixed(2)} V`],
      ]} />
    </TryIt>
    <Prose>
      <h2>Solve one on paper</h2>
      <p>Take a 9 V supply, R₁ = 1 kΩ, and R₂ = R₃ = 2 kΩ. Call the unknown junction voltage <strong>V</strong>.</p>
      <ol>
        <li><strong>Write each current with Ohm’s law.</strong> I₁ = (9 − V) ÷ 1000. I₂ = V ÷ 2000. I₃ = V ÷ 2000.</li>
        <li><strong>Apply the current law.</strong> (9 − V) ÷ 1000 = V ÷ 2000 + V ÷ 2000.</li>
        <li><strong>Tidy up.</strong> Multiply through by 1000: 9 − V = V, so V = 4.5 V.</li>
        <li><strong>Work back.</strong> I₁ = 4.5 mA, I₂ = I₃ = 2.25 mA. Check: 2.25 + 2.25 = 4.5.</li>
      </ol>
      <div className="tip">This is called nodal analysis. Circuit simulators, including the meter in this app, do the same thing for every junction at once.</div>
      <p>You’ll use it to <Link to="/projects/circuit-analysis">predict a circuit</Link> before you switch it on, or try <Link to="/workbench?circuit=loaded-divider">a loaded divider on the workbench</Link>.</p>
    </Prose>
  </Lesson>
}
