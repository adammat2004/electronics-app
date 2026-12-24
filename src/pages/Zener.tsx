import { useState } from 'react'
import { Link } from 'react-router-dom'
import Lesson from '../components/Lesson'
import { Metrics, Pick, Prose, Slide, TryIt } from '../components/LessonKit'
import { ohmsOptions, ohmsText } from '../content/format'
import { Dot, Sym, Wire } from '../components/Symbols'
import { zenerRegulator } from '../sim/supply'
import type { Question } from '../components/Quiz'

const ID = 'zener'
const SERIES = ohmsOptions([47, 100, 220, 470, 1000])
const LOADS = ohmsOptions([100, 220, 470, 1000, 10000])
const QUIZ: Question[] = [
  { text: 'Which way round does a Zener go when it’s holding a voltage steady?', opts: ['Stripe towards +', 'Stripe towards −'], right: 0, why: 'It works in reverse breakdown, so the cathode (stripe) faces the positive side.' },
  { text: 'What does the series resistor do?', opts: ['Sets the output voltage', 'Limits the current and takes up the extra voltage', 'Stores charge'], right: 1, why: 'Without it, the Zener would draw as much current as the supply can give.' },
  { text: 'The load starts drawing more current. What happens in the Zener?', opts: ['Its current falls by the same amount', 'Its current rises', 'Nothing'], right: 0, why: 'The resistor’s current is fixed while the output is steady. Whatever the load takes, the Zener gives up, until it has none left.' },
  { text: 'What is a Zener best suited to?', opts: ['Powering a motor', 'A reference voltage or clamping a spike', 'Charging a phone'], right: 1, why: 'It wastes current constantly, so it suits small jobs. Use a regulator to power things.' },
]

export default function Zener() {
  const [input, setInput] = useState(5)
  const [series, setSeries] = useState(220)
  const [load, setLoad] = useState(1000)
  const r = zenerRegulator({ input, zener: 5.1, series, load })
  const hot = r.power > 500
  return <Lesson id={ID} goals={3} quiz={QUIZ} lead="Most diodes block reverse voltage until they fail. A Zener is built to give way at a precise voltage and hold it there, over and over.">
    <Prose>
      <h2>Breakdown on purpose</h2>
      <p>Connect a 5.1 V Zener <strong>backwards</strong>, with its stripe towards +. Below 5.1 V it blocks. At 5.1 V it starts to conduct, and it conducts just enough to stop the voltage going higher. A series resistor soaks up the rest.</p>
    </Prose>
    <TryIt lesson={ID} title="Hold 5.1 V" goals={[
      ['Raise the input until the output settles at 5.1 V.', r.holding],
      ['Load it too heavily, so the output slips below 5.1 V with at least 9 V in.', !r.holding && input >= 9],
      ['Hold 5.1 V from a 12 V input with the Zener under 100 mW.', r.holding && input === 12 && r.power < 100],
    ]}>
      <svg className="lab-diagram" viewBox="0 0 620 285" role="img" aria-label={`${input} volts in, ${r.output.toFixed(2)} volts out. ${r.zenerCurrent.toFixed(1)} milliamps in the Zener.`}>
        <Wire mA={r.zenerCurrent + r.loadCurrent} d="M90 105V55H170" /><Wire mA={r.zenerCurrent + r.loadCurrent} d="M250 55H360" />
        <Wire mA={r.zenerCurrent} d="M360 55V110" /><Wire mA={r.loadCurrent} d="M360 55H510V110" />
        <Wire mA={r.zenerCurrent} d="M360 190V235" /><Wire mA={r.loadCurrent} d="M510 190V235H360" /><Wire mA={r.zenerCurrent + r.loadCurrent} d="M360 235H90V185" />
        {hot && <circle cx="360" cy="150" r="38" fill="#ff3b30" opacity=".3" />}
        <Sym kind="battery" x={90} y={145} rot={90} /><Sym kind="resistor" x={210} y={55} /><Sym kind="zener" x={360} y={150} rot={270} color={r.holding ? '#0b37c4' : undefined} /><Sym kind="resistor" x={510} y={150} rot={90} />
        <Dot x={360} y={55} /><Dot x={360} y={235} />
        <text x="120" y="150">{input} V</text><text x="210" y="90" textAnchor="middle">{ohmsText(series)}</text>
        <text x="332" y="146" textAnchor="end">5.1 V Zener</text><text x="332" y="167" textAnchor="end">{r.zenerCurrent.toFixed(1)} mA</text>
        <text x="484" y="146" textAnchor="end">Load</text><text x="484" y="167" textAnchor="end">{r.loadCurrent.toFixed(1)} mA</text>
        <text x="510" y="38" textAnchor="middle" style={{ fill: '#082b9c' }}>{r.output.toFixed(2)} V out</text>
      </svg>
      <div className="lab-controls">
        <Slide label="Input" value={input} min={3} max={15} unit="V" onChange={setInput} />
        <Pick label="Series resistor" value={series} options={SERIES} onChange={setSeries} />
        <Pick label="Load" value={load} options={LOADS} onChange={setLoad} />
      </div>
      <Metrics items={[['Output', `${r.output.toFixed(2)} V`, r.holding ? 'good' : undefined], ['Zener current', `${r.zenerCurrent.toFixed(1)} mA`], ['Zener power', `${r.power.toFixed(0)} mW`, hot ? 'bad' : undefined]]} />
      {hot && <p className="verdict bad">Too hot. A common small Zener is rated for 500 mW. Use a larger series resistor.</p>}
    </TryIt>
    <Prose>
      <h2>Good for small jobs</h2>
      <ul>
        <li><strong>Reference:</strong> a steady voltage to compare a sensor against.</li>
        <li><strong>Clamp:</strong> stops a spike on an input pin before it reaches the chip.</li>
        <li><strong>Not for power:</strong> it burns current even with no load. A <Link to="/theory/regulators">voltage regulator</Link> does that job far better.</li>
      </ul>
    </Prose>
  </Lesson>
}
