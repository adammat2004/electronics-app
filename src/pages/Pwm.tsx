import LevelEyebrow from '../components/LevelEyebrow'
import { allCorrect } from '../content/quiz'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Quiz, { type Question } from '../components/Quiz'
import { useProgress } from '../state/progress'

const LESSON_ID = 'pwm'

const QUIZ: Question[] = [
  { text: 'analogWrite(9, 128) keeps pin 9 on for about...', opts: ['Half the time', 'A quarter of the time', 'All the time'], right: 0, why: '128 is about half of 255, so the pin is HIGH about half of each cycle.' },
  { text: 'Which pin can do PWM on an Arduino Uno?', opts: ['Pin 2', 'Pin 9', 'Pin 13'], right: 1, why: 'Only the pins marked ~ (3, 5, 6, 9, 10, 11) can do PWM.' },
  { text: 'Why doesn’t a PWM LED look like it’s flickering?', opts: ['It switches hundreds of times a second, too fast to see', 'The resistor smooths it out', 'It really is at half voltage'], right: 0, why: 'At about 490 switches a second your eyes just average it into steady, dimmer light.' },
]

function Wave({ duty }: { duty: number }) {
  const periods = 4
  const w = 400
  const pw = w / periods
  const high = 20
  const low = 90
  let d = `M0 ${low}`
  for (let i = 0; i < periods; i++) {
    const x0 = i * pw
    const on = (duty / 255) * pw
    if (on > 0) d += ` L${x0} ${high} L${x0 + on} ${high}`
    d += ` L${x0 + on} ${low} L${x0 + pw} ${low}`
  }
  const avgY = low - (low - high) * (duty / 255)
  return (
    <svg viewBox="-34 0 450 112" role="img" aria-label={`Square wave: on ${Math.round((duty / 255) * 100)} percent of each cycle.`} style={{ width: '100%', height: 'auto' }}>
      <text x="-6" y={high + 4} fontSize="11" textAnchor="end" fill="#4A5361" fontFamily="Inter, sans-serif">5 V</text>
      <text x="-6" y={low + 4} fontSize="11" textAnchor="end" fill="#4A5361" fontFamily="Inter, sans-serif">0 V</text>
      <line x1="0" x2={w} y1={low} y2={low} stroke="#D9DEE4" />
      <path d={d} fill="none" stroke="#0D9488" strokeWidth="3" strokeLinejoin="round" />
      <line x1="0" x2={w} y1={avgY} y2={avgY} stroke="#F5A524" strokeWidth="2" strokeDasharray="6 4" />
      <text x={w} y={avgY - 6} fontSize="11" textAnchor="end" fill="#9A5B00" fontWeight="700" fontFamily="Inter, sans-serif">average {((5 * duty) / 255).toFixed(2)} V</text>
    </svg>
  )
}

export default function Pwm() {
  const [p, update] = useProgress()
  const [duty, setDuty] = useState(64)
  const [slow, setSlow] = useState(false)
  const [phaseOn, setPhaseOn] = useState(true)
  const done = !!p.done[LESSON_ID]
  const allRight = allCorrect(p.quiz[LESSON_ID], QUIZ)
  const frac = duty / 255

  // Slow motion: one cycle per second so you can see the switching.
  useEffect(() => {
    if (!slow) return
    let t: ReturnType<typeof setTimeout>
    const cycle = (on: boolean) => {
      setPhaseOn(on)
      const ms = on ? frac * 1000 : (1 - frac) * 1000
      t = setTimeout(() => cycle(!on), Math.max(ms, 1))
    }
    cycle(frac > 0)
    return () => clearTimeout(t)
  }, [slow, frac])

  const glow = slow ? (phaseOn && frac > 0 ? 1 : 0) : frac

  return (
    <div className="page narrow">
      <div className="stack" style={{ gap: 10 }}>
        <LevelEyebrow concept={LESSON_ID} />
        <h1>PWM: fake analog</h1>
        <p className="lead">A digital pin can only be fully on or fully off. So how does an Arduino make an LED glow at half brightness? It cheats, very quickly.</p>
      </div>

      <section className="stack" style={{ fontSize: 17, lineHeight: 1.65 }}>
        <h2 style={{ fontSize: 24 }}>Switching faster than your eye</h2>
        <p><strong>Pulse width modulation</strong> (PWM) flicks the pin on and off about 490 times a second. Change how long it stays on in each cycle, the <strong>duty cycle</strong>, and the LED looks brighter or dimmer. Your eye averages the flashes.</p>
      </section>

      <section className="card stack" style={{ gap: 18 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
          <h2 style={{ fontSize: 22 }}>Try it</h2>
          <span className="pill teal">Interactive</span>
        </div>
        <div className="row" style={{ gap: 24, alignItems: 'center' }}>
          <div className="stack" style={{ flex: '2 1 340px', gap: 14 }}>
            <Wave duty={duty} />
            <div className="stack" style={{ gap: 4 }}>
              <label htmlFor="duty" style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600, fontSize: 15 }}>
                analogWrite value <span style={{ fontFamily: 'var(--mono)' }}>{duty} ({Math.round(frac * 100)}% on)</span>
              </label>
              <input id="duty" type="range" min={0} max={255} step={1} value={duty} onChange={(e) => setDuty(parseInt(e.target.value, 10))} />
            </div>
            <code style={{ fontFamily: 'var(--mono)', background: '#F8FAFC', color: '#334155', border: '1px solid var(--line)', padding: '12px 14px', borderRadius: 10, fontSize: 15 }}>analogWrite(9, {duty});</code>
          </div>
          <div className="stack" style={{ flex: '1 1 160px', alignItems: 'center', gap: 12 }}>
            <svg viewBox="0 0 100 120" aria-label={`LED at ${Math.round(glow * 100)} percent brightness`} role="img" style={{ width: 110 }}>
              <circle cx="50" cy="44" r={20 + glow * 28} fill="#FF3B30" opacity={0.35 * glow} />
              <path d="M30 74 V44 a20 20 0 0 1 40 0 V74 z" fill="#8E2A23" />
              <path d="M30 74 V44 a20 20 0 0 1 40 0 V74 z" fill="#FF3B30" opacity={glow} />
              <rect x="26" y="72" width="48" height="8" rx="2" fill="#6E201B" />
              <line x1="42" y1="80" x2="42" y2="118" stroke="#A9AEB5" strokeWidth="3" />
              <line x1="58" y1="80" x2="58" y2="110" stroke="#A9AEB5" strokeWidth="3" />
            </svg>
            <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 15, fontWeight: 600 }}>
              <input type="checkbox" checked={slow} onChange={(e) => setSlow(e.target.checked)} /> Slow motion
            </label>
            <span className="muted" style={{ fontSize: 13, textAlign: 'center' }}>{slow ? 'One cycle per second: you can see it switching.' : 'Full speed: looks like steady light.'}</span>
          </div>
        </div>
      </section>

      <section className="stack" style={{ fontSize: 17, lineHeight: 1.65 }}>
        <h2 style={{ fontSize: 24 }}>Using it</h2>
        <p>Only pins with a <strong>~</strong> next to the number can do PWM: 3, 5, 6, 9, 10 and 11 on an Uno. Give <code>analogWrite</code> a value from 0 (always off) to 255 (always on).</p>
        <div className="tip">PWM also controls motor speed and servo position, which you’ll meet in the Motors and power level.</div>
      </section>

      <Quiz lessonId={LESSON_ID} questions={QUIZ} />

      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <Link to="/path" className="btn btn-ghost">Back to path</Link>
        {done ? (
          <Link to="/projects/fader" className="btn btn-primary">Next: LED fader</Link>
        ) : (
          <button type="button" className="btn btn-primary" disabled={!allRight} onClick={() => update((s) => ({ ...s, done: { ...s.done, [LESSON_ID]: true } }))}>
            {allRight ? 'Mark lesson complete' : 'Answer the quiz to finish'}
          </button>
        )}
      </div>
    </div>
  )
}
