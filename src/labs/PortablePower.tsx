import Lab, { type Experiment } from './Lab'
import { useExperiment } from './useExperiment'
import { Metrics, Pick } from '../components/LessonKit'
import { BATTERIES, INTERVALS, REGULATORS, daysText, portable, type PortableSettings } from '../sim/battery'

const INITIAL: PortableSettings = { battery: 'aa2', regulator: 'ams1117', interval: 'always', protected: false, charger: 'none' }

function Diagram({ s, m }: { s: PortableSettings; m: ReturnType<typeof portable> }) {
  const live = m.share > 0
  const line = m.fried ? '#e5484d' : live ? '#0c9a70' : '#9aa1b8'
  const usable = Math.round(m.share * 100)
  return <svg className="lab-diagram" viewBox="0 0 640 220" role="img" aria-label={`${m.battery.name}, ${usable}% usable, through ${m.regulator.name} to a 3.3 volt sensor. ${m.fried ? 'The regulator is damaged by too much voltage.' : live ? `Runs for ${daysText(m.days)}.` : 'The sensor will not run.'}`}>
    <path d="M190 105H265M385 105H460" stroke={line} strokeWidth="5" />
    <rect x="35" y="60" width="150" height="90" rx="12" fill="#2f3555" /><rect x="185" y="88" width="10" height="34" rx="3" fill="#a9afbf" />
    <rect x="43" y="68" width="134" height="74" rx="7" fill="#4a5179" /><rect x="43" y="68" width={134 * m.share} height="74" rx="7" fill="#27b588" />
    <text x="110" y="101" textAnchor="middle" style={{ fill: 'white' }}>{m.battery.nominal} V</text><text x="110" y="123" textAnchor="middle" style={{ fill: 'white', fontSize: 13 }}>{usable}% usable</text>
    <rect x="265" y="65" width="120" height="80" rx="9" fill={m.fried ? '#8f3125' : '#252840'} />
    <text x="325" y="101" textAnchor="middle" style={{ fill: 'white' }}>{s.regulator === 'buck' ? 'Buck' : m.regulator.name.split(' ')[0]}</text><text x="325" y="123" textAnchor="middle" style={{ fill: 'white', fontSize: 13 }}>{m.fried ? 'Damaged' : '3.3 V out'}</text>
    <rect x="460" y="50" width="140" height="110" rx="12" fill={live ? '#16785f' : '#7a8395'} /><rect x="498" y="74" width="64" height="40" rx="5" fill="#1d2230" />
    <circle cx="482" cy="140" r="6" fill={live ? '#6dff9f' : '#4d5463'} />
    <text x="540" y="145" textAnchor="middle" style={{ fill: 'white', fontSize: 13 }}>{live ? 'Running' : 'Off'}</text>
    {live && <path d="M522 38q8-10 16 0M514 30q16-18 32 0" stroke="#0b37c4" strokeWidth="3" fill="none" strokeLinecap="round" />}
    <text x="110" y="182" textAnchor="middle">{m.battery.name}</text><text x="325" y="182" textAnchor="middle">Regulator</text><text x="530" y="182" textAnchor="middle">Wireless sensor</text>
  </svg>
}

export default function PortablePower() {
  const [s, change, reset] = useExperiment('portable-power', INITIAL)
  const m = portable(s)
  const dead = m.fried ? `${m.battery.full} V is more than this regulator can take (${m.regulator.maxInput} V). It would burn out.` : m.share <= 0 ? `This pair can’t hold 3.3 V. The regulator needs at least ${(3.3 + m.regulator.headroom).toFixed(1)} V in.` : null
  const li = s.battery === 'li'
  const steps: Experiment[] = [
    {
      title: 'Give it enough headroom',
      body: 'The sensor needs 3.3 V. This regulator needs its input to stay at least 1.1 V above that, and an alkaline cell starts at 1.6 V but sinks towards 0.9 V as it empties.',
      task: 'Two AA cells can’t start the sensor. Choose a battery that can.',
      hint: 'You need at least 4.4 V. Count the cells: three AAs start at 4.8 V.',
      error: dead,
      success: 'It runs. Look at how much of the battery is usable before the voltage gets too low. Unused charge is wasted charge.',
    },
    {
      title: 'Stop wasting energy',
      body: 'A linear regulator turns extra voltage into heat. From 9 V it wastes over 60%. A buck converter trades voltage for current instead.',
      task: 'Use the 9 V block and find a regulator that puts at least 80% of the energy into the sensor.',
      hint: 'Keep the sensor always awake for this test. The MCP1700 can’t take 9 V.',
      error: s.battery !== 'pp3' ? 'Use the 9 V block for this test.' : dead ?? (s.interval !== 'always' ? 'Keep the sensor always awake for this test.' : m.efficiency < .8 ? `Only ${Math.round(m.efficiency * 100)}% reaches the sensor. The rest is heat.` : null),
      success: 'About 87%, and more than twice the running time. But it still only lasts hours. The regulator isn’t the biggest problem.',
    },
    {
      title: 'Let it sleep',
      body: 'Awake with its radio on, the sensor draws 80 mA. Asleep, it draws 0.02 mA. A garden thermometer doesn’t need to be awake all the time: ten seconds per reading is plenty.',
      task: 'Get at least 30 days from three AA cells.',
      hint: 'Sleep longer, then look at “Regulator idle”. That current flows even while the sensor sleeps. The MCP1700 idles at only 0.0016 mA.',
      error: s.battery !== 'aa3' ? 'Use three AA cells.' : dead ?? (m.days >= 30 ? null : s.interval === 'always' || s.interval === 'minute' ? 'It’s awake too often. Try longer gaps between readings.' : 'The sensor is asleep, but the regulator isn’t. Find one with a lower idle current.'),
      success: 'Sleep did more than any battery upgrade. Now the regulator’s own idle current matters more than its efficiency.',
    },
    {
      title: 'Go lithium, safely',
      body: 'A lithium-ion cell stays near 3.7 V for most of its charge and weighs less than three AAs. It also needs respect: protection against abuse, and a charger that stops at 4.2 V.',
      task: 'Switch to the 18650 with a regulator that works from it. Add cell protection and the right charger.',
      hint: 'The cell never reaches 4.4 V, so the AMS1117 is out. Charge with constant current, then constant voltage (CC/CV).',
      error: !li ? 'Choose the 18650 lithium-ion cell.' : dead ?? (!s.protected ? 'Use a protected cell, so a short or a deep discharge can’t turn dangerous.' : s.charger === 'usb' ? 'Never connect a cell straight to 5 V. It would overcharge and could catch fire.' : s.charger === 'nimh' ? 'A NiMH charger uses the wrong method and won’t stop at 4.2 V.' : s.charger !== 'cccv' ? 'Choose how it will be charged.' : null),
      success: 'Protected cell, correct charger. Charge it where you can see it, on a surface that won’t burn.',
    },
    {
      title: 'Meet the brief',
      body: 'Your sensor is going up a tree, and nobody wants to climb it often. The client wants most of a year between charges in a light case.',
      task: 'Run for 300 days or more with a battery under 60 g. Keep the lithium protection and charger.',
      hint: 'Combine everything: low idle current, long sleep and the lightest battery with enough energy.',
      error: dead ?? (m.battery.grams > 60 ? `At ${m.battery.grams} g the battery is too heavy.` : m.days < 300 ? `${daysText(m.days)} isn’t long enough yet.` : li && (!s.protected || s.charger !== 'cccv') ? 'Put the lithium protection and the right charger back.' : null),
      success: 'About a year on paper. In real use expect less, because cells slowly lose charge on their own and cold weather cuts their capacity. A small solar panel would close the gap.',
    },
  ]
  return <Lab id="portable-power" steps={steps} reset={reset} hardware={<>
    <p>Start with AA cells. Move to lithium only once the rest works, with a protected cell and a ready-made charger board.</p>
    <ol>
      <li>Put 3 × AA in a switched holder. Connect + to the regulator’s input and − to ground.</li>
      <li>Check the regulator’s pinout in its datasheet. The MCP1700 and AMS1117 have different pin orders.</li>
      <li>Fit the input and output capacitors from the datasheet: 1 µF each for the MCP1700.</li>
      <li>Measure 3.3 V at the output before connecting the sensor.</li>
      <li>To check your sleep current, put the meter in line on its µA range. Many development boards have a power LED that draws more than the sleeping chip.</li>
    </ol>
    <p><a href="https://www.microchip.com/wwwproducts/en/MCP1700" target="_blank" rel="noreferrer">MCP1700 datasheet</a></p>
  </>}>
    <Diagram s={s} m={m} />
    <div className="lab-controls">
      <Pick label="Battery" value={s.battery} options={BATTERIES.filter(b => b.id !== 'coin').map(b => [b.id, `${b.name}, ${b.mah} mAh, ${b.grams} g`] as const)} onChange={battery => change({ battery })} />
      <Pick label="Regulator" value={s.regulator} options={REGULATORS.map(r => [r.id, r.name] as const)} onChange={regulator => change({ regulator })} />
      <Pick label="Take a reading" value={s.interval} options={INTERVALS.map(i => [i.id, i.name] as const)} onChange={interval => change({ interval })} />
    </div>
    {li && <div className="lab-controls">
      <Pick label="Charger" value={s.charger} options={[['none', 'Choose a charger'], ['usb', 'Straight from USB 5 V'], ['nimh', 'NiMH charger'], ['cccv', 'Lithium-ion CC/CV charger']] as const} onChange={charger => change({ charger })} />
      <label className="inline"><input type="checkbox" checked={s.protected} onChange={e => change({ protected: e.target.checked })} />Protected cell</label>
    </div>}
    <Metrics items={[
      ['Running time', m.fried ? 'Damaged' : daysText(m.days), m.share > 0 ? undefined : 'bad'],
      ['Reaches the sensor', m.share > 0 ? `${Math.round(m.efficiency * 100)}%` : '0%'],
      ['Regulator idle', `${m.regulator.idle} mA`],
    ]} />
    <p className="lab-note">Uses typical datasheet figures and average current. Ignores self-discharge, temperature and the extra sag from radio bursts. <a href="#/theory/batteries">Lithium safety rules</a></p>
  </Lab>
}
