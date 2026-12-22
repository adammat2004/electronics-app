import Lab, { type Experiment } from './Lab'
import { useExperiment } from './useExperiment'
import { Metrics, Pick } from '../components/LessonKit'
import { ohmsText } from '../content/format'
import { Dot, Sym, Wire } from '../components/Symbols'
import { projectById, projectProgress } from '../content/path'
import { loaded, near, thevenin } from '../sim/analysis'
import { useProgress } from '../state/progress'

const ID = 'circuit-analysis'
const PAIRS: Record<string, [number, number]> = { a: [1000, 2000], b: [470, 1000], c: [270, 560], d: [100, 220] }
const LOAD = 2000

interface Settings {
  pair: string
  connected: boolean
  open: string
  node: string
  i1: string
  vth: string
  rth: string
}
const INITIAL: Settings = { pair: 'a', connected: false, open: '', node: '', i1: '', vth: '', rth: '' }

function Answer({ label, unit, value, onChange }: { label: string; unit: string; value: string; onChange: (v: string) => void }) {
  return <label>{label} ({unit})<input type="text" inputMode="decimal" autoComplete="off" value={value} onChange={e => onChange(e.target.value)} /></label>
}

export default function CircuitAnalysis() {
  const [s, change, reset] = useExperiment(ID, INITIAL)
  const [p] = useProgress()
  const project = projectById(ID)!
  const { step, done } = projectProgress(project, p)
  const passed = done || !!p.passed[ID]?.[step]
  const final = step === 4
  // Earlier steps are worked with fixed values so every answer has one solution.
  const [r1, r2] = PAIRS[final ? s.pair : 'a']
  const connected = final ? s.connected : step === 1 || step === 2
  const eq = thevenin(9, r1, r2)
  const out = loaded(eq, connected ? LOAD : Infinity)
  const i1 = (9 - out.volts) / r1 * 1000
  const i2 = out.volts / r2 * 1000
  const idle = 9000 / (r1 + r2)
  // Readings stay hidden until the prediction is checked.
  const show = final || passed
  const hidden = (text: string) => show ? text : '?'
  const number = (v: string) => v.trim() !== '' && Number.isFinite(Number(v.replace(',', '.')))

  const steps: Experiment[] = [
    {
      title: 'Predict the open voltage',
      body: 'R₁ and R₂ share one loop with a 9 V battery, so the same current flows through both. Find it with Ohm’s law: 9 V divided by the total resistance. Then multiply by R₂ to get the voltage at the output.',
      task: 'Work out the output voltage with nothing connected, then check it against the meter.',
      hint: 'Total resistance is 3 kΩ, so 3 mA flows. The voltage across R₂ is 3 mA × 2 kΩ.',
      error: !number(s.open) ? 'Type your predicted voltage.' : near(s.open, 6) ? null : 'The meter disagrees. Find the loop current first, then multiply it by R₂.',
      success: '6 V. The output gets two thirds of the supply because R₂ is two thirds of the total resistance.',
    },
    {
      title: 'Add a load',
      body: 'Now a 2 kΩ load joins the output. It sits between the same two nets as R₂, so they’re in parallel. Replace them with a single resistor, then treat it as a divider again.',
      task: 'Predict the output voltage with the load connected.',
      hint: 'Two equal 2 kΩ resistors in parallel make 1 kΩ. That’s now equal to R₁.',
      error: !number(s.node) ? 'Type your predicted voltage.' : near(s.node, 4.5) ? null : near(s.node, 6) ? 'That was the voltage without the load. It drops once current is drawn.' : 'Not quite. What single resistor equals 2 kΩ in parallel with 2 kΩ?',
      success: '4.5 V. The load pulled the output down by a quarter, which would ruin a sensor reading.',
    },
    {
      title: 'Add up the junction',
      body: 'Kirchhoff’s current law says the current through R₁ must equal the current through R₂ plus the current through the load. Both of those have 4.5 V across 2 kΩ.',
      task: 'Predict the current through R₁ in milliamps.',
      hint: '4.5 V ÷ 2 kΩ is 2.25 mA for each branch. Or check it the other way: R₁ has 9 − 4.5 V across 1 kΩ.',
      error: !number(s.i1) ? 'Type your predicted current.' : near(s.i1, 4.5) ? null : near(s.i1, 2.25) ? 'That’s one branch. R₁ carries both.' : 'Work out each branch below the junction, then add them.',
      success: '4.5 mA in, 2.25 mA + 2.25 mA out. The same answer from both sides means the working is right.',
    },
    {
      title: 'Swap it for two numbers',
      body: 'You could redo all that for every load. Or find the Thévenin equivalent once. Vth is the open output voltage. For Rth, imagine the battery replaced by a wire: R₁ and R₂ then both run from the output to ground.',
      task: 'Enter Vth, and Rth to the nearest ohm.',
      hint: 'You found Vth in the first step. Rth is 1000 × 2000 ÷ 3000.',
      error: !number(s.vth) || !number(s.rth) ? 'Enter both values.' : !near(s.vth, eq.volts) ? 'Vth is the output with no load. Look back at the first step.' : near(s.rth, 3000) ? 'Seen from the output, the two resistors are in parallel, not in series.' : near(s.rth, eq.ohms) ? null : 'Work out R₁ and R₂ in parallel, in ohms.',
      success: '6 V behind 667 Ω. Test it: a 2 kΩ load gets 6 × 2000 ÷ 2667 = 4.5 V, as before.',
    },
    {
      title: 'Design a better one',
      body: 'A stiffer divider has a smaller Rth, so a load barely moves it. But smaller resistors also waste more current all day long. Engineers trade one against the other.',
      task: 'Connect the load. Keep the output at 5.5 V or more while the divider alone draws less than 12 mA.',
      hint: 'Every pair has nearly the same ratio. Step down through the sizes and stop as soon as the output is high enough.',
      error: !s.connected ? 'Connect the 2 kΩ load to test your design.' : out.volts < 5.5 ? 'The output sags too far. You need a smaller Rth.' : idle >= 12 ? 'The output is solid, but the divider wastes too much current.' : null,
      success: '270 Ω and 560 Ω: 5.57 V loaded, for 10.8 mA. If that’s still too much waste, a buffer amplifier or a regulator is the next step up.',
    },
  ]

  return <Lab id={ID} steps={steps} reset={reset} hardware={<>
    <p>You need a 9 V battery and clip, a breadboard, a multimeter, one 1 kΩ and two 2 kΩ resistors (or two 2.2 kΩ, and rework the sums).</p>
    <ol>
      <li>Run the 1 kΩ from the battery’s + to an empty column. Run a 2 kΩ from that column to −.</li>
      <li>Set the meter to DC volts. Put black on − and red on the shared column. Expect about 6 V.</li>
      <li>Add the second 2 kΩ from the same column to −, and read again. Expect about 4.5 V.</li>
      <li>Your readings will differ by a few percent. The battery is rarely exactly 9 V and most resistors are accurate to 1% or 5%.</li>
    </ol>
  </>}>
    <svg className="lab-diagram" viewBox="0 0 620 300" role="img" aria-label={`9 volt battery, R1 ${ohmsText(r1)} to the output, R2 ${ohmsText(r2)} to ground${connected ? ', and a 2 kilohm load' : ', no load connected'}. Output ${hidden(out.volts.toFixed(2) + ' volts')}.`}>
      <Wire mA={i1} d="M100 115V60H180" /><Wire mA={i1} d="M260 60H360" />
      <Wire mA={i2} d="M360 60V115M360 195V250" /><Wire mA={i1} d="M360 250H100V195" />
      <Wire mA={connected ? out.milliamps : 0} d={connected ? 'M360 60H520V115M520 195V250H360' : 'M360 60H450'} />
      <Sym kind="battery" x={100} y={155} rot={90} /><Sym kind="resistor" x={220} y={60} /><Sym kind="resistor" x={360} y={155} rot={90} />
      {connected && <Sym kind="resistor" x={520} y={155} rot={90} color="#b35a00" />}
      <Dot x={360} y={60} />{connected && <Dot x={360} y={250} />}
      {!connected && <circle cx="454" cy="60" r="5" fill="white" stroke="#343d61" strokeWidth="2.5" />}
      <text x="130" y="160">9 V</text><text x="220" y="95" textAnchor="middle">R₁ {ohmsText(r1)}</text><text x="334" y="160" textAnchor="end">R₂ {ohmsText(r2)}</text>
      {connected && <text x="494" y="160" textAnchor="end">Load 2 kΩ</text>}
      <text x="360" y="38" textAnchor="middle" style={{ fill: '#4c33c8' }}>Output {hidden(`${out.volts.toFixed(2)} V`)}</text>
    </svg>
    <div className="lab-controls">
      {step === 0 && <Answer label="Output voltage" unit="V" value={s.open} onChange={open => change({ open })} />}
      {step === 1 && <Answer label="Output voltage with load" unit="V" value={s.node} onChange={node => change({ node })} />}
      {step === 2 && <Answer label="Current through R₁" unit="mA" value={s.i1} onChange={v => change({ i1: v })} />}
      {step === 3 && <><Answer label="Vth" unit="V" value={s.vth} onChange={vth => change({ vth })} /><Answer label="Rth" unit="Ω" value={s.rth} onChange={rth => change({ rth })} /></>}
      {final && <>
        <Pick label="R₁ and R₂" value={s.pair} options={Object.entries(PAIRS).map(([k, [a, b]]) => [k, `${ohmsText(a)} and ${ohmsText(b)}`] as const)} onChange={pair => change({ pair })} />
        <label className="inline"><input type="checkbox" checked={s.connected} onChange={e => change({ connected: e.target.checked })} />Connect 2 kΩ load</label>
      </>}
    </div>
    <Metrics items={step === 3 ? [['Vth', hidden(`${eq.volts.toFixed(2)} V`)], ['Rth', hidden(ohmsText(eq.ohms))], ['Output with load', '4.50 V']]
      : [['Output', hidden(`${out.volts.toFixed(2)} V`)], ['R₁ current', step === 2 || show ? hidden(`${i1.toFixed(2)} mA`) : '?'], final ? ['Divider alone', `${idle.toFixed(1)} mA`] : ['Load current', connected ? hidden(`${out.milliamps.toFixed(2)} mA`) : 'No load']]} />
    <p className="lab-note">{show ? 'Readings come from a simulated circuit with an ideal battery and exact resistors.' : 'The meter stays covered until your prediction is right. Paper and a calculator are part of the kit here.'} <a href="#/theory/kirchhoff">Review Kirchhoff’s laws</a></p>
  </Lab>
}
