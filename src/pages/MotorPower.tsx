import { useState } from 'react'
import { Link } from 'react-router-dom'
import LessonEnd from '../components/LessonEnd'
import type { Question } from '../components/Quiz'

const LESSON_ID = 'motor-power'

const QUIZ: Question[] = [
  { text: 'What does the diode across a motor do?', opts: ['Gives the switch-off spike a safe path', 'Makes the motor faster', 'Stops the motor running backwards'], right: 0, why: 'When the current stops suddenly, the motor’s coil pushes back with a big voltage spike. The diode lets that current loop harmlessly through the motor.' },
  { text: 'Which way round does the flyback diode go?', opts: ['Stripe (cathode) towards +5V', 'Stripe towards the transistor'], right: 0, why: 'In normal running it’s reverse-biased and does nothing. It only conducts the spike, which comes out of the transistor end.' },
  { text: 'You power a motor from a separate battery pack. What else must you connect?', opts: ['The battery’s − to the Arduino’s GND', 'The battery’s + to 5V', 'Nothing'], right: 0, why: 'Both circuits need a shared ground so the transistor’s base signal has a reference to push against.' },
  { text: 'Your Arduino resets every time the servo moves. Most likely cause?', opts: ['The servo pulls the 5V supply down', 'Wrong servo angle', 'Serial is too fast'], right: 0, why: 'A starting motor can draw a big burst of current, the voltage dips, and the Arduino browns out. Use a separate supply or a big capacitor.' },
]

/** Voltage at the transistor's collector over time, around the moment the motor is switched off. */
function spikePath(diode: boolean, w: number, h: number, vmax: number) {
  const pts: string[] = []
  for (let i = 0; i <= 200; i++) {
    const t = i / 200 // 0..1, switch-off at t = 0.4
    let v: number
    if (t < 0.4) v = 0.2 // transistor on: collector near 0 V
    else {
      const dt = (t - 0.4) * 60
      v = diode ? 5 + 0.7 * Math.exp(-dt * 0.8) * (dt < 0.2 ? dt * 5 : 1) : 5 + 55 * Math.exp(-dt * 1.4) * Math.min(1, dt * 8)
      if (diode && dt > 3) v = 5
    }
    const x = (t * w).toFixed(1)
    const y = (h - (Math.min(v, vmax) / vmax) * h).toFixed(1)
    pts.push(`${i === 0 ? 'M' : 'L'}${x} ${y}`)
  }
  return pts.join(' ')
}

export default function MotorPower() {
  const [diode, setDiode] = useState(false)
  const [switched, setSwitched] = useState(false)
  const W = 520
  const H = 200
  const vmax = 65

  return (
    <div className="page narrow">
      <div className="stack" style={{ gap: 10 }}>
        <Link to="/path" className="eyebrow">Level 5 · Motors and power</Link>
        <h1>Powering motors safely</h1>
        <p className="lead">Motors are hungry, noisy and they fight back. Three habits keep your Arduino and transistors alive: a transistor to switch, a diode across the motor, and enough power with a shared ground.</p>
      </div>

      <section className="row" style={{ gap: 16 }}>
        {[
          ['1. Never from a pin', 'A pin gives about 20 mA; a small motor wants 100–500 mA, and several times that while starting. Always switch it with a transistor (or a motor driver chip).'],
          ['2. A diode across it', 'A motor is a coil of wire. Cut its current and the coil fights back with a voltage spike that can kill the transistor. A diode gives that spike somewhere safe to go.'],
          ['3. Enough power, one ground', 'Bigger motors need their own battery or supply. Join that supply’s − to the Arduino’s GND, or the transistor can’t switch properly.'],
        ].map(([t, b]) => (
          <div key={t} className="card stack" style={{ flex: '1 1 220px', gap: 8, padding: 20 }}>
            <h2 style={{ fontSize: 18 }}>{t}</h2>
            <p style={{ fontSize: 15, lineHeight: 1.55 }}>{b}</p>
          </div>
        ))}
      </section>

      <section className="card stack" style={{ gap: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <h2 style={{ fontSize: 22 }}>See the spike</h2>
          <div role="group" aria-label="Flyback diode" className="segmented">
            <button type="button" aria-pressed={!diode} onClick={() => { setDiode(false); setSwitched(false) }}>No diode</button>
            <button type="button" aria-pressed={diode} onClick={() => { setDiode(true); setSwitched(false) }}>With diode</button>
          </div>
        </div>
        <p className="muted" style={{ fontSize: 15 }}>This graph shows the voltage on the transistor’s collector. While the motor runs it sits near 0 V. Switch the motor off and watch what happens.</p>
        <svg viewBox={`-44 -14 ${W + 60} ${H + 44}`} role="img" aria-label={switched ? (diode ? 'With the diode, the collector voltage rises to about 5.7 volts and settles at 5 volts.' : 'Without a diode, the collector voltage spikes to about 60 volts.') : 'The motor is running and the collector sits near 0 volts.'} style={{ width: '100%', height: 'auto', background: 'var(--bg)', borderRadius: 12 }}>
          <g fontFamily="Inter, Arial, sans-serif" fontSize="11" fill="#4A5361">
            {[0, 5, 20, 40, 60].map((v) => {
              const y = H - (v / vmax) * H
              return (
                <g key={v}>
                  <line x1="0" x2={W} y1={y} y2={y} stroke={v === 40 ? '#F2B8B5' : '#E3E6EB'} strokeDasharray={v === 40 ? '5 4' : undefined} />
                  <text x="-8" y={y + 4} textAnchor="end">{v} V</text>
                </g>
              )
            })}
            <text x={W - 4} y={H - (40 / vmax) * H - 6} textAnchor="end" fill="#B42318">PN2222 limit: 40 V</text>
            <line x1={0.4 * W} x2={0.4 * W} y1="0" y2={H} stroke="#8E949B" strokeDasharray="3 3" />
            <text x={0.4 * W + 6} y="10">switch off</text>
            <path d={switched ? spikePath(diode, W, H, vmax) : spikePath(diode, 0.4 * W / 0.4, H, vmax).split(' L').slice(0, 81).join(' L')} fill="none" stroke={switched && !diode ? '#B42318' : '#0D9488'} strokeWidth="2.5" strokeLinejoin="round" />
            <text x={W / 2} y={H + 26} textAnchor="middle">time →</text>
          </g>
        </svg>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-amber" onClick={() => setSwitched(true)} disabled={switched}>Switch the motor off</button>
          <button type="button" className="btn btn-ghost" onClick={() => setSwitched(false)} disabled={!switched}>Run it again</button>
          <span role="status" style={{ fontWeight: 600, color: switched ? (diode ? 'var(--good)' : 'var(--bad)') : 'var(--muted)' }}>
            {switched ? (diode ? 'The diode clamps it to about 5.7 V. The transistor is safe.' : 'A spike of about 60 V: well over the transistor’s 40 V limit.') : 'Motor running.'}
          </span>
        </div>
      </section>

      <section className="stack" style={{ fontSize: 17, lineHeight: 1.65 }}>
        <h2 style={{ fontSize: 24 }}>Servos and power</h2>
        <p>A servo has its own driver inside, so the signal wire can go straight to a pin. But its motor still pulls a burst of current when it starts, which can dip the Arduino’s 5 V and make it reset. One small servo on USB power is usually fine. For two or more, or bigger servos, power them from a separate 5–6 V supply and <strong>join the grounds</strong>.</p>
        <div className="tip">A 100–470 µF capacitor across the servo’s power wires near the breadboard smooths out those bursts.</div>
        <p>Put it into practice in <Link to="/projects/servo-dial">Servo dial</Link> and <Link to="/projects/fan">Fan controller</Link>.</p>
      </section>

      <LessonEnd lessonId={LESSON_ID} questions={QUIZ} />
    </div>
  )
}
