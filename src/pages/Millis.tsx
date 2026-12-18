import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import LevelEyebrow from '../components/LevelEyebrow'
import LessonEnd from '../components/LessonEnd'
import type { Question } from '../components/Quiz'

const LESSON_ID = 'millis'

const QUIZ: Question[] = [
  { text: 'What does millis() give you?', opts: ['A pause of one millisecond', 'The milliseconds since the board started', 'The time of day'], right: 1, why: 'It’s a stopwatch that starts at 0 when the Arduino powers up and never stops.' },
  { text: 'last = 2000 and millis() is 2600. With an interval of 500, should the LED toggle?', opts: ['Yes, 600 ms have passed', 'No'], right: 0, why: '2600 − 2000 = 600, which is more than 500. Toggle, then set last = 2600.' },
  { text: 'Why use unsigned long for times?', opts: ['int overflows after about 32 seconds of milliseconds', 'It is faster', 'Arduino needs it for pins'], right: 0, why: 'An int on an Uno stops at 32,767. unsigned long lasts about 49 days.' },
  { text: 'In a state machine, what does the state variable hold?', opts: ['How many times loop() has run', 'Which stage the program is in right now', 'The pin numbers'], right: 1, why: 'loop() looks at the state, runs only that stage’s rule, and changes state when something happens.' },
]

/** Two LEDs blinking at their own rates, run the millis() way. */
function TwoBlinks() {
  const [rateA, setRateA] = useState(500)
  const [rateB, setRateB] = useState(1300)
  const [s, setS] = useState({ a: false, b: false, lastA: 0, lastB: 0, now: 0 })
  const start = useRef(0)
  useEffect(() => {
    if (!start.current) start.current = performance.now()
    const t = setInterval(() => {
      const n = performance.now() - start.current
      setS((p) => {
        const next = { ...p, now: n }
        if (n - p.lastA >= rateA) Object.assign(next, { a: !p.a, lastA: n })
        if (n - p.lastB >= rateB) Object.assign(next, { b: !p.b, lastB: n })
        return next
      })
    }, 20)
    return () => clearInterval(t)
  }, [rateA, rateB])
  const now = s.now
  const led = (on: boolean, color: string, label: string) => (
    <div style={{ display: 'grid', justifyItems: 'center', gap: 8 }}>
      <span aria-hidden="true" style={{ width: 46, height: 46, borderRadius: '50%', background: on ? color : '#3b2a2a', boxShadow: on ? `0 0 24px ${color}` : 'none', transition: 'background .05s' }} />
      <span style={{ fontWeight: 600, fontSize: 14 }}>{label}: {on ? 'on' : 'off'}</span>
    </div>
  )
  return (
    <section className="card stack" style={{ gap: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
        <h2 style={{ fontSize: 22 }}>Two blinks, no delay()</h2>
        <span className="pill teal">Interactive</span>
      </div>
      <div style={{ display: 'flex', gap: 40, justifyContent: 'center' }}>
        {led(s.a, '#FF3B30', 'LED A')}
        {led(s.b, '#2BD46A', 'LED B')}
      </div>
      <label style={{ display: 'grid', gap: 4, fontWeight: 600, fontSize: 15 }}>LED A interval: {rateA} ms
        <input type="range" min={100} max={2000} step={50} value={rateA} onChange={(e) => setRateA(Number(e.target.value))} />
      </label>
      <label style={{ display: 'grid', gap: 4, fontWeight: 600, fontSize: 15 }}>LED B interval: {rateB} ms
        <input type="range" min={100} max={2000} step={50} value={rateB} onChange={(e) => setRateB(Number(e.target.value))} />
      </label>
      <pre className="code-block" aria-live="off">{`millis() = ${Math.round(now)}
if (millis() - lastA >= ${rateA})  // ${Math.round(now - s.lastA)} ms so far
if (millis() - lastB >= ${rateB}) // ${Math.round(now - s.lastB)} ms so far`}</pre>
      <p className="muted" style={{ fontSize: 14, margin: 0 }}>With delay() you can’t do this: while the sketch waits for LED A, LED B is stuck.</p>
    </section>
  )
}

type Light = 'GREEN' | 'AMBER' | 'RED'
const NEXT: Record<Light, { to: Light; after: number; why: string }> = {
  GREEN: { to: 'AMBER', after: 3000, why: 'WAIT pressed and 3 s of green' },
  AMBER: { to: 'RED', after: 1500, why: '1.5 s' },
  RED: { to: 'GREEN', after: 4000, why: '4 s' },
}
const COLORS: Record<Light, string> = { GREEN: '#2BD46A', AMBER: '#FFC21A', RED: '#FF3B30' }

/** The crossing's state machine, running live. */
function StateMachine() {
  const [m, setM] = useState({ state: 'GREEN' as Light, waiting: false, since: 0, now: 0 })
  const start = useRef(0)
  useEffect(() => {
    if (!start.current) start.current = performance.now()
    const t = setInterval(() => {
      const n = performance.now() - start.current
      setM((p) => {
        const rule = NEXT[p.state]
        if (n - p.since > rule.after && (p.state !== 'GREEN' || p.waiting))
          return { state: rule.to, since: n, now: n, waiting: p.state === 'AMBER' ? false : p.waiting }
        return { ...p, now: n }
      })
    }, 50)
    return () => clearInterval(t)
  }, [])
  const { state, waiting, since, now } = m
  const setWaiting = (w: boolean) => setM((p) => ({ ...p, waiting: w }))
  const order: Light[] = ['GREEN', 'AMBER', 'RED']
  return (
    <section className="card stack" style={{ gap: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
        <h2 style={{ fontSize: 22 }}>A state machine</h2>
        <span className="pill teal">Interactive</span>
      </div>
      <svg viewBox="0 0 560 170" role="img" aria-label={`State diagram. Current state: ${state}.${waiting ? ' Someone is waiting to cross.' : ''}`} style={{ width: '100%', height: 'auto' }}>
        <defs><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="#5b6478" /></marker></defs>
        {order.map((s, i) => {
          const x = 90 + i * 190
          const active = s === state
          return (
            <g key={s}>
              <circle cx={x} cy="70" r="46" fill={active ? COLORS[s] : 'white'} stroke={COLORS[s]} strokeWidth="4" />
              <text x={x} y="76" textAnchor="middle" fontWeight="700" fontSize="15" fill={active ? '#1d1b2e' : '#4a5361'}>{s}</text>
              {i < 2 && <>
                <path d={`M${x + 50} 70H${x + 140}`} stroke="#5b6478" strokeWidth="2.5" markerEnd="url(#arrow)" />
                <text x={x + 95} y="58" textAnchor="middle" fontSize="12" fill="#4a5361">{NEXT[s].why}</text>
              </>}
            </g>
          )
        })}
        <path d="M470 116Q280 190 90 116" fill="none" stroke="#5b6478" strokeWidth="2.5" markerEnd="url(#arrow)" />
        <text x="280" y="164" textAnchor="middle" fontSize="12" fill="#4a5361">{NEXT.RED.why}</text>
      </svg>
      <div style={{ display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap' }}>
        <button className="btn btn-primary" onClick={() => setWaiting(true)} disabled={waiting}>{waiting ? 'Waiting to cross…' : 'Press WAIT'}</button>
        <span className="muted" style={{ fontSize: 14 }}>In {state} for {((now - since) / 1000).toFixed(1)} s</span>
      </div>
    </section>
  )
}

export default function Millis() {
  return (
    <div className="page narrow">
      <div className="stack" style={{ gap: 10 }}>
        <LevelEyebrow concept={LESSON_ID} />
        <h1>Doing two things at once</h1>
        <p className="lead">delay() is easy, but while it waits your Arduino is deaf and blind. Swap waiting for checking the clock, and one loop() can juggle lights, buttons and sensors together.</p>
      </div>

      <section className="stack" style={{ fontSize: 17, lineHeight: 1.65 }}>
        <h2 style={{ fontSize: 24 }}>Check the clock instead of waiting</h2>
        <p><strong>millis()</strong> returns how many milliseconds have passed since the board started. Note the time when something happens. Then, on every pass of loop(), subtract: if enough time has passed, act, and note the new time. loop() never stops, so it can check a button or a second LED in between.</p>
        <pre className="code-block">{`unsigned long last = 0;

void loop() {
  if (millis() - last >= 500) {  // half a second since the last change?
    last = millis();
    digitalWrite(13, !digitalRead(13));  // toggle the LED
  }
  // ...free to do other things here
}`}</pre>
      </section>

      <TwoBlinks />

      <section className="stack" style={{ fontSize: 17, lineHeight: 1.65 }}>
        <h2 style={{ fontSize: 24 }}>Remember where you are: states</h2>
        <p>Without delay() the code can’t just run top to bottom, so it needs to remember which stage it’s at. Keep that in a variable called <strong>state</strong>. Each pass, loop() only checks the rule for the current state, and switches state when that rule says so. This is a <strong>state machine</strong>.</p>
      </section>

      <StateMachine />

      <section className="stack" style={{ fontSize: 17, lineHeight: 1.65 }}>
        <h2 style={{ fontSize: 24 }}>Debouncing</h2>
        <p>Button contacts bounce for a few milliseconds, so one press can look like several. The millis() fix: only accept a change if it’s been at least 50 ms since the last one. You can also add a 100 nF <Link to="/theory/capacitors">capacitor</Link> across the button to smooth the bounces in hardware.</p>
        <pre className="code-block">{`if (digitalRead(2) == LOW && millis() - lastPress > 50) {
  lastPress = millis();
  count++;
}`}</pre>
        <p>Put it together in the <Link to="/projects/crossing">Pedestrian crossing</Link>.</p>
      </section>

      <LessonEnd lessonId={LESSON_ID} questions={QUIZ} />
    </div>
  )
}
