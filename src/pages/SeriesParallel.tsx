import LevelEyebrow from '../components/LevelEyebrow'
import { allCorrect } from '../content/quiz'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { parallel, series } from '../content/circuits'
import Schematic from '../components/Schematic'
import Quiz, { type Question } from '../components/Quiz'
import { useProgress } from '../state/progress'

const LESSON_ID = 'series-parallel'

const QUIZ: Question[] = [
  { text: 'Two 100 Ω resistors in series. What is the total resistance?', opts: ['50 Ω', '100 Ω', '200 Ω'], right: 2, why: 'In series, resistances add: 100 + 100 = 200 Ω.' },
  { text: 'Two 100 Ω resistors in parallel. What is the total resistance?', opts: ['50 Ω', '100 Ω', '200 Ω'], right: 0, why: 'Two equal resistors in parallel give half: two paths, so twice the current.' },
  { text: 'Christmas lights where one dead bulb turns off the whole string are wired in...', opts: ['Series', 'Parallel'], right: 0, why: 'In series there is only one path, so one break stops everything.' },
  { text: 'In a parallel circuit, each branch gets...', opts: ['The full battery voltage', 'Half the voltage', 'The same current'], right: 0, why: 'Every branch connects straight across the battery, so each sees the full voltage.' },
]

function Slider({ id, label, value, unit, min, max, step, onChange }: { id: string; label: string; value: number; unit: string; min: number; max: number; step: number; onChange: (v: number) => void }) {
  return (
    <div className="stack" style={{ gap: 4 }}>
      <label htmlFor={id} style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600, fontSize: 15 }}>
        {label} <span style={{ fontFamily: 'var(--mono)' }}>{unit === 'V' ? value.toFixed(1) : value} {unit}</span>
      </label>
      <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(parseFloat(e.target.value))} />
    </div>
  )
}

export default function SeriesParallel() {
  const [p, update] = useProgress()
  const [mode, setMode] = useState<'series' | 'parallel'>('series')
  const [v, setV] = useState(9)
  const [r1, setR1] = useState(220)
  const [r2, setR2] = useState(470)
  const result = mode === 'series' ? series(v, r1, r2) : parallel(v, r1, r2)
  const done = !!p.done[LESSON_ID]
  const allRight = allCorrect(p.quiz[LESSON_ID], QUIZ)

  return (
    <div className="page narrow">
      <div className="stack" style={{ gap: 10 }}>
        <LevelEyebrow concept={LESSON_ID} />
        <h1>Series and parallel circuits</h1>
        <p className="lead">There are two ways to connect parts: one after another, or side by side. Which one you pick changes how current and voltage are shared.</p>
      </div>

      <section className="row" style={{ gap: 20 }}>
        <div className="card stack" style={{ flex: '1 1 300px', gap: 10 }}>
          <h2 style={{ fontSize: 20 }}>Series: one path</h2>
          <p style={{ lineHeight: 1.6 }}>Parts sit one after another in a single loop. The <strong>same current</strong> flows through each, and the battery's voltage is <strong>shared</strong> between them.</p>
          <p className="muted" style={{ fontFamily: 'var(--mono)', fontSize: 15 }}>R total = R1 + R2</p>
        </div>
        <div className="card stack" style={{ flex: '1 1 300px', gap: 10 }}>
          <h2 style={{ fontSize: 20 }}>Parallel: several paths</h2>
          <p style={{ lineHeight: 1.6 }}>Each part gets its own branch across the battery. Every branch gets the <strong>full voltage</strong>, and the currents <strong>add up</strong>.</p>
          <p className="muted" style={{ fontFamily: 'var(--mono)', fontSize: 15 }}>R total = (R1 × R2) ÷ (R1 + R2)</p>
        </div>
      </section>

      <section className="card stack" style={{ gap: 18 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <h2 style={{ fontSize: 22 }}>Try it</h2>
          <div role="group" aria-label="Circuit type" className="segmented">
            <button type="button" aria-pressed={mode === 'series'} onClick={() => setMode('series')}>Series</button>
            <button type="button" aria-pressed={mode === 'parallel'} onClick={() => setMode('parallel')}>Parallel</button>
          </div>
        </div>
        <p className="muted" style={{ fontSize: 15 }}>The moving dots show current: the faster they move, the more current flows.</p>
        <div style={{ background: 'var(--bg)', borderRadius: 12, padding: 12 }}>
          <Schematic mode={mode} volts={v} r1={r1} r2={r2} result={result} />
        </div>
        <div className="row" style={{ gap: 20 }}>
          <div className="stack" style={{ flex: '1 1 260px', gap: 14 }}>
            <Slider id="sp-v" label="Battery" value={v} unit="V" min={1} max={12} step={0.5} onChange={setV} />
            <Slider id="sp-r1" label="R1" value={r1} unit="Ω" min={100} max={1000} step={10} onChange={setR1} />
            <Slider id="sp-r2" label="R2" value={r2} unit="Ω" min={100} max={1000} step={10} onChange={setR2} />
          </div>
          <dl aria-live="polite" style={{ flex: '1 1 220px', margin: 0, display: 'grid', gridTemplateColumns: 'auto auto', gap: '10px 16px', alignContent: 'start', background: 'var(--bg)', borderRadius: 12, padding: 18, fontSize: 15 }}>
            <dt className="muted">Total resistance</dt><dd style={{ margin: 0, fontWeight: 700, fontFamily: 'var(--mono)' }}>{result.totalOhms.toFixed(0)} Ω</dd>
            <dt className="muted">Total current</dt><dd style={{ margin: 0, fontWeight: 700, fontFamily: 'var(--mono)' }}>{result.totalMilliamps.toFixed(1)} mA</dd>
            <dt className="muted">Through R1</dt><dd style={{ margin: 0, fontFamily: 'var(--mono)' }}>{result.r1.mA.toFixed(1)} mA, {result.r1.volts.toFixed(2)} V</dd>
            <dt className="muted">Through R2</dt><dd style={{ margin: 0, fontFamily: 'var(--mono)' }}>{result.r2.mA.toFixed(1)} mA, {result.r2.volts.toFixed(2)} V</dd>
          </dl>
        </div>
        <div className="tip">
          {mode === 'series'
            ? 'Notice: adding a resistor in series always lowers the current. The bigger resistor takes the bigger share of the voltage.'
            : 'Notice: the total resistance is always smaller than the smallest branch. More paths means more current.'}
        </div>
      </section>

      <section className="stack" style={{ fontSize: 17, lineHeight: 1.65 }}>
        <h2 style={{ fontSize: 24 }}>Where you'll see this</h2>
        <p>Your Blink project is a <strong>series</strong> circuit: pin 13, resistor, LED and ground in one loop, so the resistor limits the LED's current. When you add more LEDs later, each gets its <strong>own</strong> resistor on its own pin, which keeps them independent.</p>
      </section>

      <Quiz lessonId={LESSON_ID} questions={QUIZ} />

      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <Link to="/path" className="btn btn-ghost">Back to path</Link>
        {done ? (
          <Link to="/path" className="btn btn-primary">Back to the learning path</Link>
        ) : (
          <button type="button" className="btn btn-primary" disabled={!allRight} onClick={() => update((s) => ({ ...s, done: { ...s.done, [LESSON_ID]: true } }))}>
            {allRight ? 'Mark lesson complete' : 'Answer the quiz to finish'}
          </button>
        )}
      </div>
    </div>
  )
}
