import { useState } from 'react'
import { Link } from 'react-router-dom'
import Lesson from '../components/Lesson'
import { Choice, Metrics, Prose, Slide, TryIt } from '../components/LessonKit'
import type { Question } from '../components/Quiz'
import { describeLightLevel, formatOhms, ldrOhms } from '../sim/analog'

const ID = 'dividers'

const QUIZ: Question[] = [
  { text: 'R1 and R2 are both 10 kΩ, across 5 V. What is Vout?', opts: ['0 V', '2.5 V', '5 V'], right: 1, why: 'Equal resistors split the voltage in half.' },
  { text: 'You make R2 (the bottom resistor) much bigger than R1. Vout moves towards...', opts: ['0 V', '5 V'], right: 1, why: 'The bigger resistor takes the bigger share of the voltage, and Vout is the voltage across R2.' },
  { text: 'A light sensor is R1 and a 10 kΩ resistor is R2. The room gets brighter. What happens to Vout?', opts: ['It goes up', 'It goes down', 'It stays the same'], right: 0, why: 'More light lowers the sensor’s resistance, so R2 gets a bigger share and Vout rises.' },
  { text: 'Why can’t the Arduino just measure a light sensor’s resistance?', opts: ['Analog pins measure voltage, not resistance', 'Light sensors have no resistance', 'It needs a special library'], right: 0, why: 'analogRead measures voltage. A divider turns a change in resistance into a change in voltage.' },
]

// Log slider: 0–100 → 100 Ω … 1 MΩ
const toOhms = (t: number) => Math.round(100 * 10 ** (t / 25))
const fromOhms = (r: number) => Math.round(25 * Math.log10(r / 100))

function zigzag(x: number, y0: number, y1: number) {
  const n = 6
  const h = (y1 - y0) / n
  let d = `M${x} ${y0}`
  for (let i = 0; i < n; i++) d += ` L${x + (i % 2 ? -10 : 10)} ${y0 + h * (i + 0.5)}`
  return `${d} L${x} ${y1}`
}

function DividerSchematic({ r1, r2, vout, ldr }: { r1: number; r2: number; vout: number; ldr: boolean }) {
  const x = 120
  return (
    <svg viewBox="0 0 360 300" role="img" aria-label={`Voltage divider: 5 volts, R1 ${formatOhms(r1)}, R2 ${formatOhms(r2)}, Vout ${vout.toFixed(2)} volts.`} style={{ width: '100%', maxWidth: 420, height: 'auto', display: 'block', margin: '0 auto' }}>
      <g fontFamily="Figtree Variable, Arial, sans-serif" fontSize="14" fill="#0F172A">
        <text x={x} y="20" textAnchor="middle" fontWeight="700" fill="#D93A30">5 V</text>
        <line x1={x} y1="28" x2={x} y2="50" stroke="#0F172A" strokeWidth="2" />
        <path d={zigzag(x, 50, 120)} fill="none" stroke="#0F172A" strokeWidth="2" strokeLinejoin="round" />
        {ldr && (
          <g stroke="#E3951A" strokeWidth="2" fill="none">
            <path d="M80 60 l14 12 m-6 0 h6 v-6" />
            <path d="M74 78 l14 12 m-6 0 h6 v-6" />
          </g>
        )}
        <text x={x + 22} y="90">{ldr ? 'Light sensor' : 'R1'} <tspan fontWeight="700" fontFamily="JetBrains Mono, monospace">{formatOhms(r1)}</tspan></text>
        <line x1={x} y1="120" x2={x} y2="180" stroke="#0F172A" strokeWidth="2" />
        <circle cx={x} cy="150" r="4.5" fill="#0b37c4" />
        <line x1={x} y1="150" x2="230" y2="150" stroke="#0b37c4" strokeWidth="2" strokeDasharray="5 4" />
        <rect x="230" y="128" width="112" height="44" rx="8" fill="#0b37c4" />
        <text x="286" y="146" textAnchor="middle" fill="#fff" fontSize="11.5">Vout → A0</text>
        <text x="286" y="164" textAnchor="middle" fill="#fff" fontWeight="700" fontFamily="JetBrains Mono, monospace">{vout.toFixed(2)} V</text>
        <path d={zigzag(x, 180, 250)} fill="none" stroke="#0F172A" strokeWidth="2" strokeLinejoin="round" />
        <text x={x + 22} y="220">R2 <tspan fontWeight="700" fontFamily="JetBrains Mono, monospace">{formatOhms(r2)}</tspan></text>
        <line x1={x} y1="250" x2={x} y2="272" stroke="#0F172A" strokeWidth="2" />
        <line x1={x - 16} y1="272" x2={x + 16} y2="272" stroke="#0F172A" strokeWidth="2.4" />
        <line x1={x - 10} y1="279" x2={x + 10} y2="279" stroke="#0F172A" strokeWidth="2.4" />
        <line x1={x - 4} y1="286" x2={x + 4} y2="286" stroke="#0F172A" strokeWidth="2.4" />
        <text x={x - 30} y="277" textAnchor="end" fontWeight="700" fill="#2F6FD0">GND</text>
        {/* voltage bar */}
        <rect x="24" y="50" width="16" height="200" rx="4" fill="#EEF1F4" />
        <rect x="24" y={50 + 200 * (1 - vout / 5)} width="16" height={200 * (vout / 5)} rx="4" fill="#0b37c4" opacity="0.85" />
        <text x="32" y="44" textAnchor="middle" fontSize="10" fill="#4A5361">5 V</text>
        <text x="32" y="264" textAnchor="middle" fontSize="10" fill="#4A5361">0 V</text>
      </g>
    </svg>
  )
}

export default function Dividers() {
  const [t1, setT1] = useState(fromOhms(10000))
  const [t2, setT2] = useState(fromOhms(4700))
  const [top, setTop] = useState<'fixed' | 'ldr'>('fixed')
  const [light, setLight] = useState(50)
  const ldr = top === 'ldr'
  const r1 = ldr ? ldrOhms(light / 100) : toOhms(t1)
  const r2 = toOhms(t2)
  const vout = (5 * r2) / (r1 + r2)
  const mA = 5000 / (r1 + r2)
  const reading = Math.round((vout / 5) * 1023)
  const half = !ldr && Math.abs(vout - 2.5) < 0.005
  return <Lesson id={ID} goals={5} quiz={QUIZ} lead="Two resistors in series split a voltage between them. The point in the middle gives you a new, smaller voltage, and that’s how almost every analog sensor talks to an Arduino.">
    <Prose>
      <h2>Sharing out the voltage</h2>
      <p>Put R1 and R2 in series between 5 V and GND. The same current flows through both, so each one takes a share of the 5 V in proportion to its resistance. The voltage at the join, <strong>Vout</strong>, is the share across R2:</p>
      <div className="formula">Vout = 5 V × R2 ÷ (R1 + R2)</div>
    </Prose>
    <TryIt lesson={ID} title="Split the voltage" goals={[
      ['Split the 5 V exactly in half.', half],
      ['Keep it at half, and get the current below 0.01 mA so a battery would last.', half && mA < 0.01],
      ['Make a 5 V signal safe for a Raspberry Pi: between 3.0 and 3.3 V.', !ldr && vout >= 3 && vout <= 3.3],
      ['Put the light sensor on top and get a reading above 900.', ldr && reading > 900],
      ['Get a reading below 100 with the light sensor.', ldr && reading < 100],
    ]}>
      <Choice label="Top part" value={top} options={[['fixed', 'Resistor'], ['ldr', 'Light sensor']] as const} onChange={setTop} />
      <div className="side-by-side">
        <DividerSchematic r1={r1} r2={r2} vout={vout} ldr={ldr} />
        <div className="stacked">
          <div className="lab-controls">
            {ldr ? <Slide min={0} max={100} label="Light level" text={describeLightLevel(light / 100)} value={light} onChange={setLight} />
              : <Slide min={0} max={100} label="R1 (top)" text={formatOhms(r1)} value={t1} onChange={setT1} />}
            <Slide min={0} max={100} label="R2 (bottom)" text={formatOhms(r2)} value={t2} onChange={setT2} />
          </div>
          <Metrics items={[['Vout', `${vout.toFixed(2)} V`], ['analogRead', String(reading)], ['Current', `${mA.toFixed(mA < 0.1 ? 4 : 2)} mA`]]} />
        </div>
      </div>
      <p className="verdict">{ldr
        ? 'More light lowers the sensor’s resistance, so R2 gets a bigger share and Vout rises. That number is what a night light reads.'
        : 'Only the ratio sets Vout: 1 kΩ + 1 kΩ and 100 kΩ + 100 kΩ both give 2.5 V. Bigger values just waste less current.'}</p>
    </TryIt>
    <Prose>
      <h2>Where you’ll see this</h2>
      <p>A <strong>potentiometer</strong> is a divider in one part: its knob slides the middle leg along a resistor, so you choose the ratio by turning it. A <strong>light sensor</strong> or <strong>thermistor</strong> is a resistor that changes on its own, so pairing it with a fixed resistor turns light or heat into a voltage the Arduino can read.</p>
      <p><Link to="/workbench?circuit=divider">Probe the divider on a breadboard</Link> and change a resistor to test your prediction. Then see how an Arduino turns a voltage into a number in <Link to="/theory/analog-read">Analog inputs and serial data</Link>.</p>
    </Prose>
  </Lesson>
}
