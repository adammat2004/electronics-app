import LevelEyebrow from '../components/LevelEyebrow'
import { allCorrect } from '../content/quiz'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useProgress } from '../state/progress'
import Quiz, { type Question } from '../components/Quiz'

const LESSON_ID = 'ohms-law'

const QUIZ: Question[] = [
  { text: 'If you double the voltage and keep the resistance the same, the current...', opts: ['Halves', 'Doubles', 'Stays the same'], right: 1, why: 'I = V ÷ R, so twice the V gives twice the I.' },
  { text: 'Which resistor lets the MOST current through at 5 V?', opts: ['100 Ω', '220 Ω', '1000 Ω'], right: 0, why: 'Less resistance means more current.' },
  { text: '9 V across a 450 Ω resistor gives a current of...', opts: ['2 mA', '20 mA', '200 mA'], right: 1, why: '9 ÷ 450 = 0.02 A, which is 20 mA.' },
]

function currentMilliamps(volts: number, ohms: number) {
  return (volts / ohms) * 1000
}

export default function OhmsLaw() {
  const [p, update] = useProgress()
  const [v, setV] = useState(5)
  const [r, setR] = useState(220)
  const mA = currentMilliamps(v, r)
  const high = mA > 20
  const allRight = allCorrect(p.quiz[LESSON_ID], QUIZ)
  const done = !!p.done[LESSON_ID]

  const complete = () => update((s) => ({ ...s, done: { ...s.done, [LESSON_ID]: true } }))

  return (
    <div className="page narrow">
      <div className="stack" style={{ gap: 10 }}>
        <LevelEyebrow concept={LESSON_ID} />
        <h1>Ohm's law</h1>
        <p className="lead">One simple rule connects voltage, current and resistance. It is how you work out which resistor keeps an LED from burning out.</p>
      </div>

      <section className="stack" style={{ fontSize: 17, lineHeight: 1.65 }}>
        <h2 style={{ fontSize: 24 }}>Think of water in a pipe</h2>
        <p><strong>Voltage (V)</strong> is the pressure pushing the water. <strong>Current (I)</strong> is how much water flows each second. <strong>Resistance (R)</strong> is how narrow the pipe is. More pressure means more flow; a narrower pipe means less.</p>
        <div className="card-dark" style={{ display: 'flex', flexWrap: 'wrap', gap: 24, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
          <span style={{ fontFamily: 'var(--display)', fontSize: 40, fontWeight: 700 }}>V = I × R</span>
          <span style={{ fontSize: 15, color: '#C9CFD8', lineHeight: 1.6 }}>Rearranged: I = V ÷ R<br />and R = V ÷ I</span>
        </div>
      </section>

      <section className="card stack" style={{ gap: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
          <h2 style={{ fontSize: 22 }}>Try it: change the circuit</h2>
          <span className="pill teal">Interactive</span>
        </div>
        <p className="muted" style={{ fontSize: 15, marginTop: -8 }}>A battery and one resistor, nothing else. Drag the sliders and watch the current.</p>
        <div className="row" style={{ gap: 28 }}>
          <div className="stack" style={{ flex: '1 1 300px', gap: 20 }}>
            <div className="stack" style={{ gap: 6 }}>
              <label htmlFor="volts" style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600, fontSize: 15 }}>Voltage <span style={{ fontFamily: 'var(--mono)' }}>{v.toFixed(1)} V</span></label>
              <input id="volts" type="range" min={0} max={12} step={0.5} value={v} onChange={(e) => setV(parseFloat(e.target.value))} />
            </div>
            <div className="stack" style={{ gap: 6 }}>
              <label htmlFor="ohms" style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600, fontSize: 15 }}>Resistance <span style={{ fontFamily: 'var(--mono)' }}>{r} Ω</span></label>
              <input id="ohms" type="range" min={100} max={1000} step={10} value={r} onChange={(e) => setR(parseInt(e.target.value, 10))} />
            </div>
          </div>
          <div className="stack" style={{ flex: '1 1 280px', background: 'var(--bg)', borderRadius: 12, padding: 20, gap: 12 }} aria-live="polite">
            <span className="muted" style={{ fontSize: 14, fontWeight: 600 }}>Current flowing</span>
            <span style={{ fontFamily: 'var(--display)', fontSize: 44, fontWeight: 700, lineHeight: 1 }}>{mA.toFixed(1)} mA</span>
            <div className="bar" style={{ height: 14 }}><span style={{ width: `${Math.min(100, (mA / 60) * 100)}%`, background: high ? '#D9480F' : 'var(--teal)' }} /></div>
            <span style={{ fontSize: 14, lineHeight: 1.5, fontWeight: 500, color: high ? 'var(--bad)' : 'var(--good)' }}>
              {v === 0 ? 'No voltage, no push: nothing flows.' : high ? 'More than 20 mA flows through this resistor. Try increasing its resistance.' : 'At most 20 mA flows through this resistor.'}
            </span>
          </div>
        </div>
      </section>

      <section className="stack" style={{ fontSize: 17, lineHeight: 1.65 }}>
        <h2 style={{ fontSize: 24 }}>Why your LED needs a resistor</h2>
        <p>For the Uno project, assume the pin is at 5 V and a red LED drops 2 V. Here is the resistor calculation for an example current of 20 mA.</p>
        <div className="card" style={{ padding: '18px 22px', fontFamily: 'var(--mono)', fontSize: 16, lineHeight: 1.8 }}>
          R = (5 V − 2 V) ÷ 0.02 A = 150 Ω<br />
          <span className="muted">Our project uses 220 Ω for about 14 mA. Check the current ratings for your own LED and board.</span>
        </div>
      </section>

      <Quiz lessonId={LESSON_ID} questions={QUIZ} />

      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <Link to="/path" className="btn btn-ghost">Back to path</Link>
        {done ? (
          <Link to="/projects/blink-led" className="btn btn-primary">Next: Blink an LED</Link>
        ) : (
          <button type="button" className="btn btn-primary" onClick={complete} disabled={!allRight} title={allRight ? undefined : 'Answer all three questions correctly first'}>
            {allRight ? 'Mark lesson complete' : 'Answer the quiz to finish'}
          </button>
        )}
      </div>
    </div>
  )
}
