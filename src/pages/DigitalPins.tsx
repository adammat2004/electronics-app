import LevelEyebrow from '../components/LevelEyebrow'
import { allCorrect } from '../content/quiz'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import Quiz, { type Question } from '../components/Quiz'
import { useProgress } from '../state/progress'

const LESSON_ID = 'digital-pins'

const QUIZ: Question[] = [
  { text: 'On an Arduino Uno, what voltage is a pin set to HIGH?', opts: ['About 0 V', 'About 3.3 V', 'About 5 V'], right: 2, why: 'The Uno runs at 5 V, so HIGH is about 5 V. (A Raspberry Pi uses 3.3 V.)' },
  { text: 'To read a button, the pin should be set as...', opts: ['OUTPUT', 'INPUT or INPUT_PULLUP'], right: 1, why: 'An input pin listens for a voltage instead of making one.' },
  { text: 'digitalRead() gives back...', opts: ['A number from 0 to 1023', 'HIGH or LOW', 'A voltage like 2.7'], right: 1, why: 'Digital means two states only. Reading in-between voltages needs analogRead(), in the Sensors and analog level.' },
]

function Meter({ volts }: { volts: number }) {
  const angle = -60 + (volts / 5) * 120
  return (
    <svg viewBox="0 0 200 130" role="img" aria-label={`Meter reading ${volts.toFixed(1)} volts`} style={{ width: 200, height: 'auto' }}>
      <rect x="4" y="4" width="192" height="122" rx="14" fill="#F5C518" stroke="#C99E00" strokeWidth="2" />
      <rect x="18" y="16" width="164" height="70" rx="6" fill="#DDE5D1" stroke="#9AA58C" />
      <path d="M51.5 52 A56 56 0 0 1 148.5 52" fill="none" stroke="#4A5361" strokeWidth="2" />
      <circle cx="100" cy="80" r="4" fill="#0F172A" />
      {[0, 1, 2, 3, 4, 5].map((v) => {
        const a = ((-60 + v * 24) * Math.PI) / 180
        return (
          <g key={v}>
            <line x1={100 + Math.sin(a) * 50} y1={80 - Math.cos(a) * 50} x2={100 + Math.sin(a) * 58} y2={80 - Math.cos(a) * 58} stroke="#4A5361" strokeWidth="2" />
            <text x={100 + Math.sin(a) * 40} y={83 - Math.cos(a) * 40} fontSize="9" textAnchor="middle" fill="#0F172A" fontFamily="Inter, sans-serif">{v}</text>
          </g>
        )
      })}
      <line x1="100" y1="80" x2={100 + Math.sin((angle * Math.PI) / 180) * 54} y2={80 - Math.cos((angle * Math.PI) / 180) * 54} stroke="#D93A30" strokeWidth="2.5" strokeLinecap="round" style={{ transition: 'all 0.3s' }} />
      <text x="100" y="112" fontSize="16" fontWeight="700" textAnchor="middle" fill="#0F172A" fontFamily="JetBrains Mono, monospace">{volts.toFixed(1)} V</text>
    </svg>
  )
}

export default function DigitalPins() {
  const [p, update] = useProgress()
  const [high, setHigh] = useState(false)
  const done = !!p.done[LESSON_ID]
  const allRight = allCorrect(p.quiz[LESSON_ID], QUIZ)
  const code = `digitalWrite(13, ${high ? 'HIGH' : 'LOW'});`

  return (
    <div className="page narrow">
      <div className="stack" style={{ gap: 10 }}>
        <LevelEyebrow concept={LESSON_ID} />
        <h1>Digital pins: HIGH and LOW</h1>
        <p className="lead">Each numbered pin on an Arduino is a tiny switch your code controls. It is either on or off, nothing in between.</p>
      </div>

      <section className="stack" style={{ fontSize: 17, lineHeight: 1.65 }}>
        <h2 style={{ fontSize: 24 }}>Two states</h2>
        <p><strong>HIGH</strong> means the pin is connected to 5 V. <strong>LOW</strong> means it is connected to 0 V, the same as GND. Computers call these 1 and 0. That is what "digital" means.</p>
      </section>

      <section className="card stack" style={{ gap: 18 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
          <h2 style={{ fontSize: 22 }}>Try it: switch pin 13</h2>
          <span className="pill teal">Interactive</span>
        </div>
        <div className="row" style={{ gap: 28, alignItems: 'center' }}>
          <div className="stack" style={{ flex: '1 1 240px', gap: 14 }}>
            <div role="group" aria-label="Pin 13 state" className="segmented" style={{ alignSelf: 'flex-start' }}>
              <button type="button" aria-pressed={!high} onClick={() => setHigh(false)}>LOW</button>
              <button type="button" aria-pressed={high} onClick={() => setHigh(true)}>HIGH</button>
            </div>
            <code style={{ fontFamily: 'var(--mono)', background: '#F8FAFC', color: '#334155', border: '1px solid var(--line)', padding: '12px 14px', borderRadius: 10, fontSize: 15 }}>{code}</code>
            <p className="muted" style={{ fontSize: 15 }} aria-live="polite">{high ? 'Pin 13 is at 5 V. Current flows through the LED to ground, so it lights.' : 'Pin 13 is at 0 V, the same as ground. No voltage difference, so no current and no light.'}</p>
          </div>
          <Meter volts={high ? 5 : 0} />
          <svg viewBox="0 0 80 110" aria-hidden="true" style={{ width: 70 }}>
            {high && <circle cx="40" cy="38" r="36" fill="#FF3B30" opacity="0.25" />}
            <path d="M22 66 V38 a18 18 0 0 1 36 0 V66 z" fill={high ? '#FF3B30' : '#8E2A23'} />
            <rect x="18" y="64" width="44" height="7" rx="2" fill={high ? '#E0362C' : '#6E201B'} />
            <line x1="32" y1="71" x2="32" y2="108" stroke="#A9AEB5" strokeWidth="3" />
            <line x1="48" y1="71" x2="48" y2="100" stroke="#A9AEB5" strokeWidth="3" />
          </svg>
        </div>
      </section>

      <section className="stack" style={{ fontSize: 17, lineHeight: 1.65 }}>
        <h2 style={{ fontSize: 24 }}>Outputs and inputs</h2>
        <p>A pin set with <code>pinMode(pin, OUTPUT)</code> <strong>drives</strong> a voltage: that is how Blink lights an LED.</p>
        <p>A pin set with <code>pinMode(pin, INPUT)</code> <strong>listens</strong> instead. <code>digitalRead(pin)</code> tells you whether something outside is holding it near 5 V (HIGH) or near 0 V (LOW). That is how an Arduino notices a button press.</p>
        <div className="tip">A Raspberry Pi works the same way, but HIGH is 3.3 V. Never connect a 5 V signal straight to a Pi pin.</div>
      </section>

      <Quiz lessonId={LESSON_ID} questions={QUIZ} />

      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <Link to="/path" className="btn btn-ghost">Back to path</Link>
        {done ? (
          <Link to="/theory/pullups" className="btn btn-primary">Next: Buttons and pull-up resistors</Link>
        ) : (
          <button type="button" className="btn btn-primary" disabled={!allRight} onClick={() => update((s) => ({ ...s, done: { ...s.done, [LESSON_ID]: true } }))}>
            {allRight ? 'Mark lesson complete' : 'Answer the quiz to finish'}
          </button>
        )}
      </div>
    </div>
  )
}
