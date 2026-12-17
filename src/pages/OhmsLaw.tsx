import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useProgress } from '../state/progress'

const LESSON_ID = 'ohms-law'

const QUIZ = [
  { text: 'If you double the voltage and keep the resistance the same, the current...', opts: ['Halves', 'Doubles', 'Stays the same'], right: 1, why: 'I = V ÷ R, so twice the V gives twice the I.' },
  { text: 'Which resistor lets the MOST current through at 5 V?', opts: ['100 Ω', '220 Ω', '1000 Ω'], right: 0, why: 'Less resistance means more current.' },
  { text: '9 V across a 450 Ω resistor gives a current of...', opts: ['2 mA', '20 mA', '200 mA'], right: 1, why: '9 ÷ 450 = 0.02 A, which is 20 mA.' },
]

export function currentMilliamps(volts: number, ohms: number) {
  return (volts / ohms) * 1000
}

export default function OhmsLaw() {
  const [p, update] = useProgress()
  const [v, setV] = useState(5)
  const [r, setR] = useState(220)
  const answers = p.quiz[LESSON_ID] ?? {}
  const mA = currentMilliamps(v, r)
  const high = mA > 20
  const allRight = QUIZ.every((q, i) => answers[i] === q.right)
  const done = !!p.done[LESSON_ID]

  const pick = (qi: number, oi: number) =>
    update((s) => ({ ...s, quiz: { ...s.quiz, [LESSON_ID]: { ...(s.quiz[LESSON_ID] ?? {}), [qi]: oi } } }))
  const complete = () => update((s) => ({ ...s, done: { ...s.done, [LESSON_ID]: true } }))

  return (
    <div className="page narrow">
      <div className="stack" style={{ gap: 10 }}>
        <Link to="/path" className="eyebrow">Level 1 · Foundations</Link>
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
              {v === 0 ? 'No voltage, no push: nothing flows.' : high ? 'Over 20 mA: more than a typical LED can take. Try a bigger resistor.' : 'Under 20 mA: a safe level for a typical LED.'}
            </span>
          </div>
        </div>
      </section>

      <section className="stack" style={{ fontSize: 17, lineHeight: 1.65 }}>
        <h2 style={{ fontSize: 24 }}>Why your LED needs a resistor</h2>
        <p>An Arduino pin gives out 5 V. A typical red LED uses about 2 V and wants around 20 mA or less. The resistor soaks up the other 3 V and sets the current:</p>
        <div className="card" style={{ padding: '18px 22px', fontFamily: 'var(--mono)', fontSize: 16, lineHeight: 1.8 }}>
          R = (5 V − 2 V) ÷ 0.02 A = 150 Ω<br />
          <span className="muted">Kits usually include 220 Ω, which gives about 14 mA: safe and still bright.</span>
        </div>
      </section>

      <section className="card stack" style={{ gap: 20 }}>
        <h2 style={{ fontSize: 22 }}>Quick check</h2>
        {QUIZ.map((q, qi) => {
          const picked = answers[qi]
          return (
            <fieldset key={qi} style={{ border: 0, margin: 0, padding: 0 }} className="stack">
              <legend style={{ fontWeight: 600, fontSize: 16, marginBottom: 10 }}>{qi + 1}. {q.text}</legend>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                {q.opts.map((label, oi) => {
                  const sel = picked === oi
                  const good = sel && oi === q.right
                  return (
                    <button key={oi} type="button" aria-pressed={sel} onClick={() => pick(qi, oi)}
                      style={{ minHeight: 44, padding: '10px 16px', borderRadius: 10, border: `2px solid ${sel ? (good ? 'var(--good)' : 'var(--bad)') : 'var(--line-strong)'}`, background: sel ? (good ? 'var(--good-soft)' : 'var(--bad-soft)') : '#fff', color: 'var(--ink)', fontWeight: 500, fontSize: 15, cursor: 'pointer' }}>
                      {label}
                    </button>
                  )
                })}
              </div>
              <span role="status" style={{ fontSize: 14, fontWeight: 500, minHeight: 20, color: picked === q.right ? 'var(--good)' : 'var(--bad)' }}>
                {picked === undefined ? '' : picked === q.right ? `Correct. ${q.why}` : `Not quite. ${q.why}`}
              </span>
            </fieldset>
          )
        })}
      </section>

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
