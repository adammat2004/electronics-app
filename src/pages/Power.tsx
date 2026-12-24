import { useState } from 'react'
import { Link } from 'react-router-dom'
import Lesson from '../components/Lesson'
import { Metrics, Pick, Prose, TryIt } from '../components/LessonKit'
import { ohmsOptions } from '../content/format'
import type { Question } from '../components/Quiz'

const ID = 'power'

const QUIZ: Question[] = [
  { text: 'A motor runs on 5 V and draws 0.4 A. How much power is that?', opts: ['2 W', '12.5 W', '0.08 W'], right: 0, why: 'P = V × I = 5 × 0.4 = 2 watts.' },
  { text: 'A resistor drops 3 V with 15 mA flowing. Is a standard ¼ W resistor OK?', opts: ['Yes, it only makes 0.045 W', 'No, it will burn'], right: 0, why: '3 V × 0.015 A = 0.045 W, well under 0.25 W.' },
  { text: 'A 2000 mAh battery powers a circuit drawing 50 mA. Roughly how long will it last?', opts: ['4 hours', '40 hours', '100 hours'], right: 1, why: '2000 ÷ 50 = 40 hours, in theory. Real batteries give a bit less.' },
  { text: 'Where does the power used by a resistor go?', opts: ['It turns into heat', 'It is stored for later', 'Back into the battery'], right: 0, why: 'Resistors turn electrical energy into heat. Too much, and they get hot enough to burn.' },
]

const RESISTORS = [10, 47, 100, 220, 470, 1000]
const BATTERIES = [
  { name: '2 × AA (3 V)', v: 3, mah: 2000 },
  { name: '9 V battery', v: 9, mah: 500 },
  { name: 'USB power bank (5 V)', v: 5, mah: 10000 },
]

const PARTS = [[0, 'Just the LED'], [45, 'LED and Arduino Uno (about 45 mA)'], [600, 'LED and Raspberry Pi 4 (about 600 mA)']] as const

export default function Power() {
  const [ohms, setOhms] = useState(1000)
  const [battery, setBattery] = useState(0)
  const [extra, setExtra] = useState<number>(0)
  // An LED on 5 V: about 2 V across the LED, the rest across the resistor.
  const mA = 3000 / ohms
  const mW = 3 * mA
  const hot = mW > 250
  const warm = mW > 125
  const b = BATTERIES[battery]
  const totalMa = mA + extra
  const hours = b.mah / totalMa
  return <Lesson id={ID} goals={4} quiz={QUIZ} lead="Voltage is the push, current is the flow. Multiply them and you get power: how fast energy is used. It tells you how hot a part gets and how long a battery lasts.">
    <Prose>
      <h2>P = V × I</h2>
      <p>Power is measured in <strong>watts</strong> (W). One volt pushing one amp is one watt. An LED uses a few hundredths of a watt; a Raspberry Pi uses 3 to 7 W; a kettle 2,000 W.</p>
      <p>Every part has a power limit. Most breadboard resistors are rated <strong>¼ W</strong>, which is 250 mW. Push more through them and the energy has to go somewhere: it turns into heat, and the resistor gets hot, changes colour and can burn.</p>
      <div className="tip">Combine with Ohm’s law and you get two handy versions: P = I² × R and P = V² ÷ R.</div>
    </Prose>
    <TryIt lesson={ID} title="How hot is that resistor?" goals={[
      ['Burn the resistor: push it past 250 mW.', hot],
      ['Make the LED as bright as you can at 20 mA or less.', ohms === 220],
    ]}>
      <p>An LED on a 5 V pin. The LED takes about 2 V, so the resistor has 3 V across it.</p>
      <div className="lab-controls"><Pick label="Resistor" value={ohms} options={ohmsOptions(RESISTORS)} onChange={setOhms} /></div>
      <svg viewBox="0 0 400 90" role="img" aria-label={`A ${ohms} ohm resistor using ${mW.toFixed(0)} milliwatts. ${hot ? 'Too hot: it will burn.' : warm ? 'Warm.' : 'Cool.'}`} style={{ width: '100%', maxWidth: 420, margin: '0 auto' }}>
        <line x1="20" y1="45" x2="380" y2="45" stroke="#A9AEB5" strokeWidth="4" />
        {warm && <ellipse cx="200" cy="45" rx="110" ry="40" fill={hot ? '#ff3b30' : '#ffb02e'} opacity={hot ? 0.35 : 0.2} />}
        <rect x="130" y="25" width="140" height="40" rx="18" fill={hot ? '#7a3b23' : '#D9BB8C'} />
        {hot && <path d="M170 18q-8-10 0-18M200 16q-8-10 0-18M230 18q-8-10 0-18" stroke="#9aa1ac" strokeWidth="3" fill="none" />}
      </svg>
      <Metrics items={[['Current', `${mA.toFixed(1)} mA`, mA > 20 ? 'bad' : undefined], ['Resistor power', `${mW.toFixed(0)} mW`, hot ? 'bad' : undefined], ['Resistor', hot ? 'Burning' : warm ? 'Warm' : 'Cool', hot ? 'bad' : 'good']]} />
      <p className={`verdict ${mA > 20 ? 'bad' : ''}`}>{mA > 20 ? `The LED and the Arduino pin are both in trouble too. Neither should carry ${mA.toFixed(0)} mA.` : 'A ¼ W resistor stays cool at under half its rating. The LED and the pin are happy as well.'}</p>
    </TryIt>
    <Prose>
      <h2>How long will the battery last?</h2>
      <p>Battery capacity is in milliamp-hours (mAh): how many milliamps it can supply for one hour. Divide by your circuit’s current for a rough running time.</p>
    </Prose>
    <TryIt lesson={ID} first={2} title="Plan a battery" goals={[
      ['Run the LED and an Uno for more than a week.', extra === 45 && hours > 168],
      ['Find a combination that goes flat in under an hour.', hours < 1],
    ]}>
      <div className="lab-controls">
        <Pick label="Battery" value={battery} options={BATTERIES.map((x, n) => [n, `${x.name}, ${x.mah} mAh`] as const)} onChange={setBattery} />
        <Pick label="It powers" value={extra} options={PARTS} onChange={setExtra} />
      </div>
      <Metrics items={[['Total current', `${totalMa.toFixed(0)} mA`], ['Power', `${((b.v * totalMa) / 1000).toFixed(2)} W`], ['Running time', hours >= 48 ? `${(hours / 24).toFixed(1)} days` : `${hours.toFixed(1)} h`]]} />
      <p>The LED’s share comes from the resistor you chose earlier. This sum ignores voltage: a real Uno or Pi also needs the right supply voltage, which <Link to="/theory/regulators">a regulator</Link> takes care of.</p>
    </TryIt>
    <Prose>
      <p>Put it to work: the <Link to="/projects/flashlight">Pocket flashlight</Link> trades brightness for battery life, and the <Link to="/projects/fan">Smart fan controller</Link> switches a motor that draws far more than a pin can give.</p>
    </Prose>
  </Lesson>
}
