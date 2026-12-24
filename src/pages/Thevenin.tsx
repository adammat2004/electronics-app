import { useState } from 'react'
import { Link } from 'react-router-dom'
import Lesson from '../components/Lesson'
import { Metrics, Pick, Prose, TryIt } from '../components/LessonKit'
import { ohmsOptions, ohmsText } from '../content/format'
import { Dot, Sym, Wire } from '../components/Symbols'
import { loaded, thevenin } from '../sim/analysis'
import type { Question } from '../components/Quiz'

const ID = 'thevenin'
const VALUES = ohmsOptions([1000, 2000, 4700, 10000])
const LOADS = ohmsOptions([500, 1000, 2000, 5000, 10000, 100000])
const QUIZ: Question[] = [
  { text: 'How do you find the Thévenin voltage?', opts: ['Measure the output with nothing connected', 'Measure the output with a short across it', 'Read it off the battery'], right: 0, why: 'With no load, no current flows through Rth, so the output shows the full Vth.' },
  { text: 'A sensor’s output looks like 3 V behind 10 kΩ. You connect a 10 kΩ load. What do you measure?', opts: ['3 V', '1.5 V', '0.3 V'], right: 1, why: 'Rth and the load form a divider with two equal halves.' },
  { text: 'To find Rth on paper, what do you do with an ideal voltage source?', opts: ['Remove it and leave a gap', 'Replace it with a wire', 'Double it'], right: 1, why: 'An ideal voltage source has no resistance of its own, so it becomes a wire. Then work out the resistance seen from the output.' },
  { text: 'You want a source whose voltage barely changes when loaded. What should Rth be?', opts: ['Much smaller than the load', 'The same as the load', 'Much bigger than the load'], right: 0, why: 'A small Rth loses very little voltage. Ten times smaller keeps the loss under about 10%.' },
]

export default function Thevenin() {
  const [r1, setR1] = useState(10000)
  const [r2, setR2] = useState(10000)
  const [load, setLoad] = useState(100000)
  const eq = thevenin(10, r1, r2)
  const out = loaded(eq, load)
  const kept = out.volts / eq.volts
  return <Lesson id={ID} goals={2} quiz={QUIZ} lead="However tangled a network of sources and resistors is, from two terminals it behaves like one voltage source with one resistor. Find those two numbers and any load becomes easy.">
    <Prose>
      <h2>Why a voltage sags</h2>
      <p>Connect a load to a voltage divider and its output drops. Thévenin’s theorem explains by how much. Replace the divider with:</p>
      <ul>
        <li><strong>Vth</strong>, the voltage at the output with nothing connected</li>
        <li><strong>Rth</strong>, the resistance seen from the output when each voltage source is replaced by a wire</li>
      </ul>
      <p>For a divider, R₁ and R₂ both lead from the output to a supply rail, so they appear in parallel.</p>
      <div className="formula">Vth = V × R₂ ÷ (R₁ + R₂) &nbsp; Rth = R₁ × R₂ ÷ (R₁ + R₂)</div>
    </Prose>
    <TryIt lesson={ID} title="Two circuits, one behaviour" goals={[
      ['Choose a load that cuts the output to exactly half of Vth.', Math.abs(kept - .5) < .001],
      ['With a 10 kΩ load, change the divider so at least 90% of Vth survives.', load === 10000 && kept >= .9],
    ]}>
      <svg className="lab-diagram" viewBox="0 0 700 300" role="img" aria-label={`A divider and its equivalent, ${eq.volts.toFixed(2)} volts behind ${ohmsText(eq.ohms)}. With a ${ohmsText(load)} load both give ${out.volts.toFixed(2)} volts.`}>
        <text x="170" y="28" textAnchor="middle">Real circuit</text><text x="525" y="28" textAnchor="middle" style={{ fill: '#082b9c' }}>Thévenin equivalent</text>
        <path d="M350 18V282" stroke="#cbd0df" strokeDasharray="5 6" />
        <Wire d="M52 110V52H165M165 132H270V165M270 245V262H52V190M165 212V262M165 132V136" />
        <Sym kind="battery" x={52} y={150} rot={90} /><Sym kind="resistor" x={165} y={92} rot={90} /><Sym kind="resistor" x={165} y={174} rot={90} /><Sym kind="resistor" x={270} y={205} rot={90} color="#b35a00" />
        <Dot x={165} y={132} /><Dot x={165} y={262} />
        <text x="82" y="155">10 V</text><text x="185" y="93">R₁ {ohmsText(r1)}</text><text x="150" y="196" textAnchor="end">{ohmsText(r2)}</text>
        <text x="288" y="122" textAnchor="middle">{out.volts.toFixed(2)} V</text><text x="290" y="210">Load</text>
        <Wire d="M430 110V72H480M560 72H620V125M620 205V262H430V190" />
        <Sym kind="battery" x={430} y={150} rot={90} color="#0b37c4" /><Sym kind="resistor" x={520} y={72} color="#0b37c4" /><Sym kind="resistor" x={620} y={165} rot={90} color="#b35a00" />
        <text x="460" y="155">{eq.volts.toFixed(2)} V</text><text x="520" y="106" textAnchor="middle">{ohmsText(eq.ohms)}</text>
        <text x="620" y="58" textAnchor="middle">{out.volts.toFixed(2)} V</text><text x="640" y="170">Load</text>
      </svg>
      <div className="lab-controls">
        <Pick label="R₁" value={r1} options={VALUES} onChange={setR1} />
        <Pick label="R₂" value={r2} options={VALUES} onChange={setR2} />
        <Pick label="Load" value={load} options={LOADS} onChange={setLoad} />
      </div>
      <Metrics items={[['Vth, no load', `${eq.volts.toFixed(2)} V`], ['Rth', ohmsText(eq.ohms)], ['Voltage kept', `${Math.round(kept * 100)}%`]]} />
    </TryIt>
    <Prose>
      <h2>Where you’ll use it</h2>
      <ul>
        <li><strong>Sensors:</strong> an Arduino’s analog input works best when the source’s Rth is 10 kΩ or less.</li>
        <li><strong>Batteries:</strong> a battery’s internal resistance is an Rth. It’s why a tired battery reads fine until you load it.</li>
        <li><strong>Measuring it for real:</strong> note the voltage with no load, then add a resistor until the voltage halves. That resistor equals Rth. Only try this with sources that can safely supply the current.</li>
      </ul>
      <p>Put it into practice in <Link to="/projects/circuit-analysis">Predict the circuit</Link>.</p>
    </Prose>
  </Lesson>
}
