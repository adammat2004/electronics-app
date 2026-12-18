import LevelEyebrow from '../components/LevelEyebrow'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import LessonEnd from '../components/LessonEnd'
import type { Question } from '../components/Quiz'
import { describeLightLevel, formatOhms, ldrOhms } from '../sim/analog'

const LESSON_ID = 'dividers'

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
      <g fontFamily="Inter, Arial, sans-serif" fontSize="14" fill="#0F172A">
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
        <circle cx={x} cy="150" r="4.5" fill="#0D9488" />
        <line x1={x} y1="150" x2="230" y2="150" stroke="#0D9488" strokeWidth="2" strokeDasharray="5 4" />
        <rect x="230" y="128" width="112" height="44" rx="8" fill="#0D9488" />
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
        <rect x="24" y={50 + 200 * (1 - vout / 5)} width="16" height={200 * (vout / 5)} rx="4" fill="#0D9488" opacity="0.85" />
        <text x="32" y="44" textAnchor="middle" fontSize="10" fill="#4A5361">5 V</text>
        <text x="32" y="264" textAnchor="middle" fontSize="10" fill="#4A5361">0 V</text>
      </g>
    </svg>
  )
}

export default function Dividers() {
  const [t1, setT1] = useState(fromOhms(10000))
  const [t2, setT2] = useState(fromOhms(10000))
  const [ldr, setLdr] = useState(false)
  const [light, setLight] = useState(0.5)
  const r1 = ldr ? ldrOhms(light) : toOhms(t1)
  const r2 = toOhms(t2)
  const vout = (5 * r2) / (r1 + r2)

  return (
    <div className="page narrow">
      <div className="stack" style={{ gap: 10 }}>
        <LevelEyebrow concept={LESSON_ID} />
        <h1>Voltage dividers</h1>
        <p className="lead">Two resistors in series split a voltage between them. The point in the middle gives you a new, smaller voltage, and that’s how almost every analog sensor talks to an Arduino.</p>
      </div>

      <section className="stack" style={{ fontSize: 17, lineHeight: 1.65 }}>
        <p>Put R1 and R2 in series between 5 V and GND. The same current flows through both, so each one takes a share of the 5 V in proportion to its resistance. The voltage at the join, <strong>Vout</strong>, is the share across R2:</p>
        <p style={{ fontFamily: 'var(--mono)', fontSize: 18, background: 'var(--soft)', borderRadius: 10, padding: '12px 16px', textAlign: 'center' }}>Vout = 5 V × R2 ÷ (R1 + R2)</p>
      </section>

      <section className="card stack" style={{ gap: 18 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <h2 style={{ fontSize: 22 }}>Try it</h2>
          <div role="group" aria-label="Top part" className="segmented">
            <button type="button" aria-pressed={!ldr} onClick={() => setLdr(false)}>Two resistors</button>
            <button type="button" aria-pressed={ldr} onClick={() => setLdr(true)}>Light sensor on top</button>
          </div>
        </div>
        <div className="row" style={{ gap: 24, alignItems: 'center' }}>
          <div style={{ flex: '1 1 300px' }}><DividerSchematic r1={r1} r2={r2} vout={vout} ldr={ldr} /></div>
          <div className="stack" style={{ flex: '1 1 260px', gap: 16 }}>
            {ldr ? (
              <div className="stack" style={{ gap: 4 }}>
                <label htmlFor="dv-light" style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600, fontSize: 15 }}>Light level <span className="muted" style={{ fontWeight: 500 }}>{describeLightLevel(light)}</span></label>
                <input id="dv-light" type="range" min={0} max={100} value={Math.round(light * 100)} onChange={(e) => setLight(Number(e.target.value) / 100)} aria-valuetext={describeLightLevel(light)} />
              </div>
            ) : (
              <div className="stack" style={{ gap: 4 }}>
                <label htmlFor="dv-r1" style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600, fontSize: 15 }}>R1 (top) <span style={{ fontFamily: 'var(--mono)' }}>{formatOhms(r1)}</span></label>
                <input id="dv-r1" type="range" min={0} max={100} value={t1} onChange={(e) => setT1(Number(e.target.value))} aria-valuetext={formatOhms(r1)} />
              </div>
            )}
            <div className="stack" style={{ gap: 4 }}>
              <label htmlFor="dv-r2" style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600, fontSize: 15 }}>R2 (bottom) <span style={{ fontFamily: 'var(--mono)' }}>{formatOhms(r2)}</span></label>
              <input id="dv-r2" type="range" min={0} max={100} value={t2} onChange={(e) => setT2(Number(e.target.value))} aria-valuetext={formatOhms(r2)} />
            </div>
            <dl aria-live="polite" style={{ margin: 0, display: 'grid', gridTemplateColumns: 'auto auto', gap: '8px 16px', background: 'var(--bg)', borderRadius: 12, padding: 16, fontSize: 15 }}>
              <dt className="muted">Vout</dt><dd style={{ margin: 0, fontWeight: 700, fontFamily: 'var(--mono)' }}>{vout.toFixed(2)} V</dd>
              <dt className="muted">analogRead(A0)</dt><dd style={{ margin: 0, fontWeight: 700, fontFamily: 'var(--mono)' }}>{Math.round((vout / 5) * 1023)}</dd>
              <dt className="muted">Current</dt><dd style={{ margin: 0, fontFamily: 'var(--mono)' }}>{((5 / (r1 + r2)) * 1000).toFixed(r1 + r2 > 50000 ? 3 : 2)} mA</dd>
            </dl>
          </div>
        </div>
        <div className="tip">
          {ldr
            ? 'Slide the light up: the sensor’s resistance falls, R2 gets a bigger share, and Vout rises. That rising number is what your night light reads.'
            : 'Only the ratio matters for Vout: 1 kΩ + 1 kΩ and 100 kΩ + 100 kΩ both give 2.5 V. Bigger values just waste less current.'}
        </div>
      </section>

      <section className="stack" style={{ fontSize: 17, lineHeight: 1.65 }}>
        <h2 style={{ fontSize: 24 }}>Where you’ll see this</h2>
        <p>A <strong>potentiometer</strong> is a divider in one part: its knob slides the middle leg along a resistor, so you choose the ratio by turning it. A <strong>light sensor</strong> or <strong>thermistor</strong> is a resistor that changes on its own, so pairing it with a fixed resistor turns light or heat into a voltage the Arduino can read.</p>
        <p><Link to="/workbench?circuit=divider">Probe the divider on a breadboard</Link> and change a resistor to test your prediction.</p>
        <p>See how an Arduino turns voltage into a number in <Link to="/theory/analog-read">Analog inputs and serial data</Link>.</p>
      </section>

      <LessonEnd lessonId={LESSON_ID} questions={QUIZ} />
    </div>
  )
}
