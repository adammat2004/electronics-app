import type React from 'react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Quiz, { allCorrect, type Question } from '../components/Quiz'
import { useProgress } from '../state/progress'

const LESSON_ID = 'pullups'
type Setup = 'none' | 'external' | 'internal'

const QUIZ: Question[] = [
  { text: 'A button pin with no resistor and nothing pressed reads...', opts: ['Always HIGH', 'Always LOW', 'Random values'], right: 2, why: 'Nothing holds the pin at a voltage, so it "floats" and picks up electrical noise.' },
  { text: 'With a pull-up resistor, pressing a button wired to GND makes the pin read...', opts: ['HIGH', 'LOW'], right: 1, why: 'The button connects the pin straight to ground, which wins over the weak pull-up.' },
  { text: 'What does INPUT_PULLUP do?', opts: ['Turns on a resistor inside the Arduino', 'Makes the pin an output', 'Reads analog values'], right: 0, why: 'The Uno has a built-in pull-up resistor on each pin. INPUT_PULLUP switches it on, so you need no extra part.' },
]

/** What the pin reads for a setup and button state. */
function reading(setup: Setup, pressed: boolean): 0 | 1 {
  if (pressed) return 0
  if (setup === 'none') return Math.random() < 0.5 ? 0 : 1
  return 1
}

function Diagram({ setup, pressed, value }: { setup: Setup; pressed: boolean; value: 0 | 1 }) {
  const ink = '#0F172A'
  const pull = setup !== 'none'
  return (
    <svg viewBox="0 0 420 260" role="img" aria-label={`Pin 2 ${pull ? 'with a pull-up resistor to 5 volts' : 'with no resistor'}, and a button to ground that is ${pressed ? 'pressed' : 'not pressed'}. The pin reads ${value ? 'HIGH' : 'LOW'}.`} style={{ width: '100%', maxWidth: 460, height: 'auto' }}>
      <text x="200" y="22" fontFamily="Inter, sans-serif" fontSize="13" fontWeight="700" fill="#D93A30" textAnchor="middle">5 V</text>
      <line x1="150" y1="30" x2="250" y2="30" stroke={ink} strokeWidth="3" />
      {pull ? (
        <>
          <path d="M200 30 V54 L191 60 L209 70 L191 80 L209 90 L191 100 L209 110 L200 116 V130" fill="none" stroke={ink} strokeWidth="3" strokeLinejoin="round" />
          <text x="218" y="88" fontFamily="Inter, sans-serif" fontSize="12" fill="#4A5361">{setup === 'internal' ? 'built-in pull-up (inside the chip)' : '10 kΩ pull-up'}</text>
          {setup === 'internal' && <rect x="160" y="40" width="250" height="84" rx="8" fill="none" stroke="#0D9488" strokeDasharray="5 4" />}
        </>
      ) : (
        <text x="200" y="88" fontFamily="Inter, sans-serif" fontSize="12" fill="#B42318" textAnchor="middle">no connection to 5 V</text>
      )}
      <line x1="60" y1="130" x2="200" y2="130" stroke={ink} strokeWidth="3" />
      {pull && <circle cx="200" cy="130" r="4" fill={ink} />}
      <rect x="10" y="114" width="50" height="32" rx="6" fill={value ? '#0D9488' : '#4A5361'} />
      <text x="35" y="134" fontFamily="Inter, sans-serif" fontSize="12" fontWeight="700" fill="#fff" textAnchor="middle">pin 2</text>
      <line x1="200" y1="130" x2="200" y2="164" stroke={ink} strokeWidth="3" />
      {/* push button symbol */}
      <circle cx="200" cy="168" r="4" fill="none" stroke={ink} strokeWidth="2.5" />
      <circle cx="200" cy="210" r="4" fill="none" stroke={ink} strokeWidth="2.5" />
      <line x1={pressed ? 204 : 214} y1="166" x2={pressed ? 204 : 214} y2="212" stroke={ink} strokeWidth="3" style={{ transition: 'all 0.1s' }} />
      <line x1={pressed ? 204 : 214} y1="189" x2={pressed ? 222 : 232} y2="189" stroke={ink} strokeWidth="3" />
      <text x="244" y="193" fontFamily="Inter, sans-serif" fontSize="12" fill="#4A5361">button</text>
      <line x1="200" y1="214" x2="200" y2="232" stroke={ink} strokeWidth="3" />
      <line x1="180" y1="232" x2="220" y2="232" stroke={ink} strokeWidth="3" />
      <line x1="187" y1="239" x2="213" y2="239" stroke={ink} strokeWidth="3" />
      <line x1="194" y1="246" x2="206" y2="246" stroke={ink} strokeWidth="3" />
      <text x="230" y="244" fontFamily="Inter, sans-serif" fontSize="12" fill="#4A5361">GND (0 V)</text>
    </svg>
  )
}

export default function Pullups() {
  const [p, update] = useProgress()
  const [setup, setSetup] = useState<Setup>('none')
  const [pressed, setPressed] = useState(false)
  const [log, setLog] = useState<(0 | 1)[]>([])
  const live = useRef({ setup, pressed })
  live.current = { setup, pressed }
  const done = !!p.done[LESSON_ID]
  const allRight = allCorrect(p.quiz[LESSON_ID], QUIZ)

  // Sample the pin like loop() would, a few times a second.
  useEffect(() => {
    const id = setInterval(() => {
      setLog((l) => [...l.slice(-23), reading(live.current.setup, live.current.pressed)])
    }, 180)
    return () => clearInterval(id)
  }, [])

  const value = log[log.length - 1] ?? 1
  const hold = {
    onPointerDown: () => setPressed(true),
    onPointerUp: () => setPressed(false),
    onPointerLeave: () => setPressed(false),
    onKeyDown: (e: React.KeyboardEvent) => {
      if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
        e.preventDefault()
        setPressed(true)
      }
    },
    onKeyUp: () => setPressed(false),
  }

  return (
    <div className="page narrow">
      <div className="stack" style={{ gap: 10 }}>
        <Link to="/path" className="eyebrow">Level 2 · Inputs and outputs</Link>
        <h1>Buttons and pull-up resistors</h1>
        <p className="lead">A button seems simple: pressed or not. But an input pin needs help knowing what "not pressed" means.</p>
      </div>

      <section className="stack" style={{ fontSize: 17, lineHeight: 1.65 }}>
        <h2 style={{ fontSize: 24 }}>The floating pin problem</h2>
        <p>Wire a button from a pin to GND. Pressed, the pin is joined to 0 V and reads LOW. But when the button is up, the pin is connected to <em>nothing</em>. It "floats" and picks up stray electrical noise, so it reads HIGH and LOW at random.</p>
        <p>The fix is a <strong>pull-up resistor</strong> from the pin to 5 V. It gently holds the pin HIGH. Pressing the button connects the pin straight to ground, which easily wins, so it reads LOW.</p>
      </section>

      <section className="card stack" style={{ gap: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <h2 style={{ fontSize: 22 }}>Try it</h2>
          <div role="group" aria-label="Pin setup" className="segmented">
            <button type="button" aria-pressed={setup === 'none'} onClick={() => setSetup('none')}>No resistor</button>
            <button type="button" aria-pressed={setup === 'external'} onClick={() => setSetup('external')}>Pull-up resistor</button>
            <button type="button" aria-pressed={setup === 'internal'} onClick={() => setSetup('internal')}>INPUT_PULLUP</button>
          </div>
        </div>
        <div className="row" style={{ gap: 20, alignItems: 'center' }}>
          <div style={{ flex: '1 1 300px' }}>
            <Diagram setup={setup} pressed={pressed} value={value} />
          </div>
          <div className="stack" style={{ flex: '1 1 240px', gap: 12 }}>
            <button type="button" className="btn btn-amber" aria-pressed={pressed} style={{ touchAction: 'none', userSelect: 'none', alignSelf: 'flex-start' }} {...hold}>
              {pressed ? 'Holding the button…' : 'Hold to press the button'}
            </button>
            <span className="muted" style={{ fontSize: 14, fontWeight: 600 }}>digitalRead(2), sampled over time:</span>
            <div aria-hidden="true" style={{ display: 'flex', gap: 3, flexWrap: 'wrap' }}>
              {log.map((v, i) => (
                <span key={i} style={{ width: 16, height: 24, borderRadius: 3, background: v ? '#0D9488' : '#D9DEE4', color: v ? '#fff' : '#0F172A', fontSize: 10, fontWeight: 700, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>{v ? 'H' : 'L'}</span>
              ))}
            </div>
            <p aria-live="polite" style={{ fontWeight: 600, color: setup === 'none' && !pressed ? 'var(--bad)' : 'var(--ink)' }}>
              {pressed ? 'Pressed: the pin is joined to ground, so it reads LOW.' : setup === 'none' ? 'Not pressed: floating. The readings jump around at random.' : 'Not pressed: the pull-up holds the pin HIGH. Steady.'}
            </p>
          </div>
        </div>
      </section>

      <section className="stack" style={{ fontSize: 17, lineHeight: 1.65 }}>
        <h2 style={{ fontSize: 24 }}>The easy way: INPUT_PULLUP</h2>
        <p>Every Uno pin has a pull-up resistor built in. Switch it on in setup() and you need no extra part:</p>
        <pre style={{ margin: 0, fontFamily: 'var(--mono)', background: '#F8FAFC', color: '#334155', border: '1px solid var(--line)', padding: '14px 16px', borderRadius: 10, fontSize: 15, overflowX: 'auto' }}>{`pinMode(2, INPUT_PULLUP);
// later, in loop():
if (digitalRead(2) == LOW) {
  // the button is pressed
}`}</pre>
        <p>Remember it is upside down: <strong>pressed reads LOW</strong>, not HIGH.</p>
      </section>

      <Quiz lessonId={LESSON_ID} questions={QUIZ} />

      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <Link to="/path" className="btn btn-ghost">Back to path</Link>
        {done ? (
          <Link to="/projects/button-led" className="btn btn-primary">Next: Button-controlled LED</Link>
        ) : (
          <button type="button" className="btn btn-primary" disabled={!allRight} onClick={() => update((s) => ({ ...s, done: { ...s.done, [LESSON_ID]: true } }))}>
            {allRight ? 'Mark lesson complete' : 'Answer the quiz to finish'}
          </button>
        )}
      </div>
    </div>
  )
}
