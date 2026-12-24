import { useState } from 'react'
import { Link } from 'react-router-dom'
import Lesson from '../components/Lesson'
import { Metrics, Pick, Prose, Slide, TryIt } from '../components/LessonKit'
import { BATTERIES, batteryById, daysText } from '../sim/battery'
import type { Question } from '../components/Quiz'

const ID = 'batteries'
const QUIZ: Question[] = [
  { text: 'A sensor resets every time its radio switches on, though the battery reads 3 V at rest. What is the likely cause?', opts: ['The battery sags under load', 'The battery voltage is too high', 'The radio is too slow'], right: 0, why: 'The burst of current drops voltage across the battery’s internal resistance.' },
  { text: 'What does 1C mean for a 2600 mAh cell?', opts: ['1 mA', '2.6 A', '26 A'], right: 1, why: 'C is the current that would empty the cell in one hour: 2600 mA.' },
  { text: 'How should a lithium-ion cell be charged?', opts: ['Straight from 5 V', 'With a charger made for lithium-ion', 'With a NiMH charger'], right: 1, why: 'It needs a constant current, then a constant 4.2 V, then a clean stop. Anything else risks a fire.' },
  { text: 'A lithium pouch cell has puffed up. What do you do?', opts: ['Press it flat', 'Charge it gently', 'Stop using it and take it for battery recycling'], right: 2, why: 'Swelling is gas from internal damage. Don’t charge, puncture or bin it.' },
]

export default function Batteries() {
  const [id, setId] = useState('aa3')
  const [load, setLoad] = useState(10)
  const b = batteryById(id)
  const sag = load / 1000 * b.ohms
  const volts = Math.max(0, b.nominal - sag)
  const rate = load / b.mah
  return <Lesson id={ID} goals={3} quiz={QUIZ} lead="Two numbers on the label, volts and milliamp-hours, don’t tell you everything. How hard you can pull on a battery matters just as much.">
    <Prose>
      <h2>Pick the right kind</h2>
      <div className="table-scroll"><table className="compare">
        <thead><tr><th>Type</th><th>Good for</th><th>Watch out for</th></tr></thead>
        <tbody>
          <tr><th>Alkaline AA</th><td>Simple builds. Safe and sold everywhere.</td><td>Voltage falls steadily from 1.5 V to about 0.9 V per cell.</td></tr>
          <tr><th>NiMH AA</th><td>Rechargeable, and strong enough for motors.</td><td>Only 1.2 V per cell.</td></tr>
          <tr><th>9 V block</th><td>Smoke alarms and meters.</td><td>Low capacity. A poor choice for motors or an Arduino.</td></tr>
          <tr><th>Coin cell</th><td>Tiny loads that last for years.</td><td>Sags badly above a few milliamps. Dangerous if swallowed, so keep away from children.</td></tr>
          <tr><th>Lithium-ion</th><td>Lots of energy for its weight, with a steady voltage.</td><td>Needs a proper charger and protection.</td></tr>
        </tbody>
      </table></div>
      <h2>Voltage sags under load</h2>
      <p>Every battery behaves as if it has a small resistor hidden inside. The more current you draw, the more voltage that <strong>internal resistance</strong> keeps for itself.</p>
      <div className="formula">V at the terminals = V battery − I × R internal</div>
    </Prose>
    <TryIt lesson={ID} title="Pull too hard" goals={[
      ['Make the coin cell sag below 2.5 V.', id === 'coin' && volts < 2.5],
      ['Find a battery that gives 500 mA and loses less than 0.1 V.', load === 500 && sag < .1],
      ['Draw more than 1C from the 9 V block or the coin cell.', (id === 'pp3' || id === 'coin') && rate > 1],
    ]}>
      <div className="drill">
        <svg viewBox="0 0 200 150" role="img" aria-label={`${b.name} giving ${volts.toFixed(2)} volts`}>
          <rect x="30" y="45" width="130" height="66" rx="9" fill="#2f3555" /><rect x="160" y="64" width="13" height="28" rx="3" fill="#a9afbf" />
          <rect x="38" y="53" width={114 * volts / b.nominal} height="50" rx="5" fill={volts / b.nominal > .9 ? '#27b588' : volts / b.nominal > .75 ? '#f5a524' : '#e5484d'} />
          <text x="95" y="86" textAnchor="middle" fontSize="22" fontWeight="700" fill="white">{volts.toFixed(2)} V</text>
        </svg>
        <div className="stack">
          <div className="lab-controls"><Pick label="Battery" value={id} options={BATTERIES.map(x => [x.id, x.name] as const)} onChange={setId} /></div>
          <div className="lab-controls"><Slide label="Load" value={load} min={0} max={1000} step={10} unit="mA" onChange={setLoad} /></div>
        </div>
      </div>
      <Metrics items={[['Lost inside', `${sag.toFixed(2)} V`, sag > b.nominal * .15 ? 'bad' : undefined], ['Discharge rate', `${rate.toFixed(2)}C`, rate > 1 ? 'bad' : undefined], ['Runs for about', load ? daysText(b.mah / load / 24) : 'Years']]} />
      <p className="lab-note">Typical figures for fresh cells. Heavy loads also shorten the running time below this simple estimate.</p>
    </TryIt>
    <Prose>
      <h2>Lithium safety</h2>
      <p>Lithium cells hold a lot of energy and can catch fire if they’re abused. They’re safe in everyday use when you follow these rules.</p>
      <ul>
        <li><strong>Buy protected cells</strong> from a known seller. The protection circuit disconnects on overcharge, over-discharge and short circuit.</li>
        <li><strong>Use a lithium-ion charger.</strong> It supplies a constant current, then holds 4.2 V until the cell is full. Stay with it and charge on a surface that won’t burn.</li>
        <li><strong>Don’t run it flat.</strong> Stop at about 3.0 V.</li>
        <li><strong>Charge between 0 and 45 °C.</strong> Never charge a frozen cell.</li>
        <li><strong>Never short, crush, pierce or solder directly to a cell.</strong> Use a holder or a cell with tabs.</li>
        <li><strong>Swollen, hot, dented or hissing?</strong> Stop using it. Move away if it’s heating up, and call the fire service if it catches fire. Recycle damaged cells at a battery collection point, never in the bin.</li>
      </ul>
      <p>Next, make one last for months in the <Link to="/projects/portable-power">Battery-powered sensor</Link>.</p>
    </Prose>
  </Lesson>
}
