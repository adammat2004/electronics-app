import { useState } from 'react'
import { Link } from 'react-router-dom'
import Lesson from '../components/Lesson'
import { Metrics, Pick, Prose, TryIt } from '../components/LessonKit'
import { Sym, WIRE } from '../components/Symbols'
import type { Question } from '../components/Quiz'

const ID = 'mosfets'
const QUIZ: Question[] = [
  { text: 'What switches a MOSFET on?', opts: ['Current into the gate', 'Voltage between gate and source', 'Heat'], right: 1, why: 'The gate is insulated. Once it’s charged, it needs almost no current to stay on.' },
  { text: 'A part’s datasheet gives its on-resistance only at 10 V on the gate. Is it a good choice for a 3.3 V ESP32?', opts: ['Yes', 'No, look for one rated at 2.5 V or 3.3 V'], right: 1, why: 'With too little gate voltage it only half switches on and overheats. The threshold voltage is where it barely starts, not where it’s ready.' },
  { text: 'Why put 10 kΩ from the gate to ground?', opts: ['To make it faster', 'So it stays off while the pin isn’t driving it', 'To limit the motor current'], right: 1, why: 'A gate left floating holds a random charge. During start-up the motor could switch itself on.' },
]
/** Rough on-resistance in ohms at each gate voltage. Null means it hasn't switched on properly. */
const PARTS = {
  standard: { name: 'IRF540N', note: 'standard', r: { 0: Infinity, 3.3: 6, 5: .35, 10: .044 } },
  logic: { name: 'IRLZ44N', note: 'logic level', r: { 0: Infinity, 3.3: .06, 5: .025, 10: .022 } },
} as const

export default function Mosfets() {
  const [part, setPart] = useState<keyof typeof PARTS>('standard')
  const [gate, setGate] = useState<0 | 3.3 | 5 | 10>(0)
  const [pull, setPull] = useState(false)
  const [boot, setBoot] = useState(false)
  const load = 6 // ohms: 2 A from 12 V
  const r = boot ? pull ? Infinity : 6 : PARTS[part].r[gate]
  const amps = r === Infinity ? 0 : 12 / (load + r)
  const watts = r === Infinity ? 0 : amps * amps * r
  const temp = 25 + watts * 62
  const full = amps > 1.95
  return <Lesson id={ID} goals={4} quiz={QUIZ} lead="A MOSFET is the switch behind nearly everything that uses real power: LED strips, drones, electric cars. It wastes less than an ordinary transistor and needs almost no current to control.">
    <Prose>
      <h2>A switch worked by voltage</h2>
      <p>It has three legs. Current flows from <strong>drain</strong> to <strong>source</strong> when there’s enough voltage on the <strong>gate</strong>. The gate is insulated from the rest, like one plate of a capacitor. You charge it to switch on and discharge it to switch off.</p>
      <p>A <Link to="/theory/transistors">bipolar transistor</Link> always loses a few tenths of a volt. A MOSFET that’s fully on behaves like a tiny resistor, called <strong>RDS(on)</strong>, often a few hundredths of an ohm.</p>
      <div className="formula">heat = I² × RDS(on)</div>
    </Prose>
    <TryIt lesson={ID} title="Switch a 2 A motor" goals={[
      ['Drive the standard MOSFET from a 3.3 V pin and see how hot it gets.', !boot && part === 'standard' && gate === 3.3],
      ['Find a part that switches fully on from a 5 V Arduino pin and stays below 40 °C.', !boot && gate === 5 && full && temp < 40],
      ['Leave the gate floating while the board starts up, and watch the motor.', boot && !pull],
      ['Fix it with a pull-down resistor.', boot && pull],
    ]}>
      <svg className="lab-diagram" viewBox="0 0 480 250" role="img" aria-label={`${PARTS[part].name} with ${boot ? 'its gate floating' : `${gate} volts on the gate`}. The motor gets ${amps.toFixed(1)} amps and the MOSFET reaches ${temp.toFixed(0)} degrees.`}>
        <g fill="none" stroke={WIRE} strokeWidth="3" strokeLinejoin="round"><path d="M280 20H320M280 20V24M280 104V110M280 206V224M262 224H298M280 190V206M90 150H226M190 224H262" />{pull && <><path d="M190 150V162" /><rect x="179" y="162" width="22" height="42" fill="#fff" /><path d="M190 204V224" /></>}</g>
        <Sym kind="motor" x={280} y={64} rot={90} /><Sym kind="nmos" x={266} y={150} />
        <circle cx="272" cy="150" r="33" fill={temp > 100 ? '#e5484d' : temp > 60 ? '#f49719' : '#0b37c4'} opacity=".16" />
        <text x="328" y="26">+12 V</text><text x="312" y="70">{amps.toFixed(1)} A</text><text x="316" y="146">{PARTS[part].name}</text><text x="316" y="168" style={{ fill: temp > 100 ? '#b42318' : undefined }}>{temp > 175 ? 'Over 175 °C' : `${temp.toFixed(0)} °C`}</text>
        <text x="84" y="146" textAnchor="end">Pin</text><text x="84" y="168" textAnchor="end">{boot ? 'floating' : `${gate} V`}</text>{pull && <text x="170" y="190" textAnchor="end">10 kΩ</text>}
      </svg>
      <div className="lab-controls">
        <Pick label="MOSFET" value={part} options={[['standard', 'IRF540N, standard'], ['logic', 'IRLZ44N, logic level']] as const} onChange={setPart} />
        <Pick label="Gate voltage" value={gate} options={[[0, '0 V (off)'], [3.3, '3.3 V'], [5, '5 V'], [10, '10 V']] as const} onChange={setGate} />
        <label className="inline"><input type="checkbox" checked={boot} onChange={e => setBoot(e.target.checked)} />Board is starting up</label>
        <label className="inline"><input type="checkbox" checked={pull} onChange={e => setPull(e.target.checked)} />Pull-down resistor</label>
      </div>
      <Metrics items={[['Motor', amps === 0 ? 'Off' : full ? 'Full power' : 'Weak', amps === 0 ? undefined : full ? 'good' : 'bad'], ['Heat', `${watts.toFixed(2)} W`, watts > 1 ? 'bad' : undefined], ['Temperature', temp > 175 ? 'Destroyed' : `${temp.toFixed(0)} °C`, temp > 100 ? 'bad' : 'good']]} />
      <p className="lab-note">{boot ? pull ? 'The resistor drains the gate, so the motor stays off until your sketch says otherwise.' : 'Until setup() runs, the pin isn’t connected to anything. The gate picks up stray charge and the motor creeps.' : 'Typical figures, with no heatsink. The motor behaves like 6 Ω. Its flyback diode is left out of the drawing. You still need one.'}</p>
    </TryIt>
    <Prose>
      <h2>Reading the datasheet</h2>
      <ul>
        <li><strong>VGS(th)</strong> is where the MOSFET just begins to conduct. Don’t use it to choose a part.</li>
        <li><strong>RDS(on)</strong> is given at certain gate voltages. Find the line that matches your pin: 4.5 V for an Uno, 2.5 V or 3.3 V for an ESP32 or Pi.</li>
        <li><strong>VDS</strong> must be well above your supply: 30 V or more for a 12 V motor.</li>
        <li>Static can punch through the thin gate. Touch something grounded before you pick one up.</li>
      </ul>
      <p>An N-channel MOSFET goes between the load and ground, as here. Four of them make an <Link to="/theory/h-bridges">H-bridge</Link>, which can also reverse a motor.</p>
    </Prose>
  </Lesson>
}
