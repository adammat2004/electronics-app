import { useState } from 'react'
import { Link } from 'react-router-dom'
import LevelEyebrow from '../components/LevelEyebrow'
import LessonEnd from '../components/LessonEnd'
import type { Question } from '../components/Quiz'
import '../labs/labs.css'

const LESSON_ID = 'power'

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

export default function Power() {
  const [ohms, setOhms] = useState(220)
  const [battery, setBattery] = useState(2)
  const [extra, setExtra] = useState(0)
  // An LED on 5 V: about 2 V across the LED, the rest across the resistor.
  const vr = 3
  const i = vr / ohms
  const pr = vr * i
  const pLed = 2 * i
  const hot = pr > 0.25
  const warm = pr > 0.125
  const b = BATTERIES[battery]
  const totalMa = i * 1000 + extra
  const hours = b.mah / totalMa
  return (
    <div className="page narrow">
      <div className="stack" style={{ gap: 10 }}>
        <LevelEyebrow concept={LESSON_ID} />
        <h1>Power and watts</h1>
        <p className="lead">Voltage is the push, current is the flow. Multiply them and you get power: how fast energy is used. It tells you how hot a part gets and how long a battery lasts.</p>
      </div>

      <section className="stack" style={{ fontSize: 17, lineHeight: 1.65 }}>
        <h2 style={{ fontSize: 24 }}>P = V × I</h2>
        <p>Power is measured in <strong>watts</strong> (W). One volt pushing one amp is one watt. An LED uses a few hundredths of a watt; a Raspberry Pi uses 3 to 7 W; a kettle 2,000 W.</p>
        <p>Every part has a power limit. Most breadboard resistors are rated <strong>¼ W</strong> (0.25 W). Push more through them and the energy has to go somewhere: it turns into heat, and the resistor gets hot, changes colour and can burn.</p>
        <div className="tip">Combine with Ohm’s law and you get two handy versions: P = I² × R and P = V² ÷ R.</div>
      </section>

      <section className="card stack" style={{ gap: 18 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
          <h2 style={{ fontSize: 22 }}>How hot is that resistor?</h2>
          <span className="pill teal">Interactive</span>
        </div>
        <p style={{ margin: 0 }}>An LED on a 5 V pin. The LED takes about 2 V, so the resistor has 3 V across it.</p>
        <div className="lab-controls">
          <label>Resistor<select value={ohms} onChange={(e) => setOhms(Number(e.target.value))}>
            {RESISTORS.map((r) => <option key={r} value={r}>{r} Ω</option>)}
          </select></label>
        </div>
        <svg viewBox="0 0 400 90" role="img" aria-label={`A ${ohms} ohm resistor using ${(pr * 1000).toFixed(0)} milliwatts. ${hot ? 'Too hot: it will burn.' : warm ? 'Warm.' : 'Cool.'}`} style={{ width: '100%', maxWidth: 420 }}>
          <line x1="20" y1="45" x2="380" y2="45" stroke="#A9AEB5" strokeWidth="4" />
          {(hot || warm) && <ellipse cx="200" cy="45" rx="110" ry="40" fill={hot ? '#ff3b30' : '#ffb02e'} opacity={hot ? 0.35 : 0.2} />}
          <rect x="130" y="25" width="140" height="40" rx="18" fill={hot ? '#7a3b23' : '#D9BB8C'} />
          {hot && <path d="M170 18q-8-10 0-18M200 16q-8-10 0-18M230 18q-8-10 0-18" stroke="#9aa1ac" strokeWidth="3" fill="none" />}
        </svg>
        <dl className="lab-metrics" aria-live="polite">
          <div><dt>Current</dt><dd>{(i * 1000).toFixed(1)} mA</dd></div>
          <div><dt>Resistor power</dt><dd>{(pr * 1000).toFixed(0)} mW</dd></div>
          <div><dt>Verdict</dt><dd style={{ color: hot ? 'var(--bad)' : warm ? '#9A5B00' : 'var(--good)' }}>{hot ? 'Burning' : warm ? 'Warm' : 'Fine'}</dd></div>
        </dl>
        <p className="muted" style={{ fontSize: 14, margin: 0 }}>{ohms < 100 ? `At ${(i * 1000).toFixed(0)} mA the LED itself would also be damaged: most are rated for 20 mA. And an Arduino pin should stay under 20 mA too.` : `The LED uses about ${(pLed * 1000).toFixed(0)} mW. A ¼ W resistor is happy below 250 mW; keep it under half that and it stays cool.`}</p>
      </section>

      <section className="card stack" style={{ gap: 18 }}>
        <h2 style={{ fontSize: 22 }}>How long will the battery last?</h2>
        <p style={{ margin: 0 }}>Battery capacity is in milliamp-hours (mAh): how many milliamps it can supply for one hour. Divide by your circuit’s current for a rough running time.</p>
        <div className="lab-controls">
          <label>Battery<select value={battery} onChange={(e) => setBattery(Number(e.target.value))}>
            {BATTERIES.map((x, n) => <option key={x.name} value={n}>{x.name}, {x.mah} mAh</option>)}
          </select></label>
          <label>Other parts<select value={extra} onChange={(e) => setExtra(Number(e.target.value))}>
            <option value={0}>Just the LED</option>
            <option value={45}>+ Arduino Uno (about 45 mA)</option>
            <option value={600}>+ Raspberry Pi 4 (about 600 mA)</option>
          </select></label>
        </div>
        <dl className="lab-metrics" aria-live="polite">
          <div><dt>Total current</dt><dd>{totalMa.toFixed(0)} mA</dd></div>
          <div><dt>Power</dt><dd>{((b.v * totalMa) / 1000).toFixed(2)} W</dd></div>
          <div><dt>Running time</dt><dd>{hours >= 48 ? `${(hours / 24).toFixed(1)} days` : `${hours.toFixed(1)} h`}</dd></div>
        </dl>
      </section>

      <section className="stack" style={{ fontSize: 17, lineHeight: 1.65 }}>
        <p>Put it to work: the <Link to="/projects/flashlight">Pocket flashlight</Link> trades brightness for battery life, and the <Link to="/projects/fan">Smart fan controller</Link> switches a motor that draws far more than a pin can give.</p>
      </section>

      <LessonEnd lessonId={LESSON_ID} questions={QUIZ} />
    </div>
  )
}
