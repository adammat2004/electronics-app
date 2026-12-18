import LevelEyebrow from '../components/LevelEyebrow'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import LessonEnd from '../components/LessonEnd'
import type { Question } from '../components/Quiz'

const LESSON_ID = 'interrupts'

const QUIZ: Question[] = [
  { text: 'loop() checks the button, then waits with delay(1000). A quick tap lasts 100 ms. What happens?', opts: ['The tap is usually missed', 'It’s always caught', 'The Arduino resets'], right: 0, why: 'The button is only looked at once a second. A short tap in between is never seen.' },
  { text: 'Which Uno pins can trigger an interrupt?', opts: ['Pins 2 and 3', 'Any pin', 'Only A0 to A5'], right: 0, why: 'On an Uno, attachInterrupt works with pins 2 and 3. Use digitalPinToInterrupt(2) to get the right number.' },
  { text: 'What should an interrupt function do?', opts: ['Something tiny, like note the time or set a flag', 'Print lots to Serial and wait with delay()', 'Run the whole program'], right: 0, why: 'Interrupt functions pause everything else. Keep them short and let loop() do the slow work.' },
  { text: 'Why mark a shared variable volatile?', opts: ['It can change at any moment, so it must always be re-read', 'It makes the variable faster', 'It stops it changing'], right: 0, why: 'Without volatile, the compiler might keep an old copy of the value and never see the interrupt’s change.' },
  { text: 'One press counts as 3. Why?', opts: ['The button contacts bounce', 'The interrupt is broken', 'FALLING counts three times'], right: 0, why: 'Metal contacts bounce for a few milliseconds. Ignore edges that come within about 50 ms of the last one.' },
]

const WINDOW = 6000 // ms of timeline shown
const TAP = 120 // how long a quick tap holds the button down

interface Press { t: number; bounces: number[] }

/** Times (ms since start) when the polling sketch looks at the button: once after each delay(1000). */
const checkTimes = (until: number) => {
  const out: number[] = []
  for (let t = 1000; t <= until; t += 1000) out.push(t)
  return out
}

function Timeline() {
  const [running, setRunning] = useState(false)
  const [now, setNow] = useState(0)
  const [presses, setPresses] = useState<Press[]>([])
  const [bouncy, setBouncy] = useState(false)
  const [debounce, setDebounce] = useState(false)
  const start = useRef(0)
  useEffect(() => {
    if (!running) return
    const t = setInterval(() => setNow(performance.now() - start.current), 40)
    return () => clearInterval(t)
  }, [running])

  const begin = () => {
    start.current = performance.now()
    setNow(0)
    setPresses([])
    setRunning(true)
  }
  const press = () => {
    if (!running) return
    const t = performance.now() - start.current
    const bounces = bouncy ? Array.from({ length: 1 + Math.floor(Math.random() * 3) }, (_, i) => t + 2 + i * 3) : []
    setPresses((ps) => [...ps, { t, bounces }])
  }

  const checks = checkTimes(now)
  const caughtByPoll = (p: Press) => checks.some((c) => c >= p.t && c <= p.t + TAP)
  const isrCount = (p: Press) => (debounce ? 1 : 1 + p.bounces.length)
  const pollCaught = presses.filter((p) => p.t + TAP < now && caughtByPoll(p)).length
  const settled = presses.filter((p) => p.t + TAP < now).length
  const isrTotal = presses.reduce((n, p) => n + isrCount(p), 0)

  const W = 640
  const left = 150
  const span = W - left - 10
  const t0 = Math.max(0, now - WINDOW)
  const X = (t: number) => left + ((t - t0) / WINDOW) * span
  const visible = (t: number) => t >= t0 && t <= now
  const rowY = { poll: 40, isr: 120 }

  return (
    <section className="card stack" style={{ gap: 14 }}>
      <h2 style={{ fontSize: 22 }}>Try it: tap the button</h2>
      <p className="muted" style={{ fontSize: 15 }}>Both sketches spend most of their time in delay(1000). Start the clock, then tap the button quickly a few times and compare what each one notices.</p>
      <svg viewBox={`0 0 ${W} 180`} role="img" aria-label={`Timeline. Polling has caught ${pollCaught} of ${settled} taps. The interrupt has run ${isrTotal} times for ${presses.length} taps.`} style={{ width: '100%', height: 'auto', background: 'var(--bg)', borderRadius: 12 }}>
        <text x="12" y={rowY.poll + 4} fontSize="13" fontWeight="700" fill="var(--ink)">Polling</text>
        <text x="12" y={rowY.poll + 20} fontSize="11" fill="#7A8592">digitalRead, delay</text>
        <text x="12" y={rowY.isr + 4} fontSize="13" fontWeight="700" fill="var(--ink)">Interrupt</text>
        <text x="12" y={rowY.isr + 20} fontSize="11" fill="#7A8592">attachInterrupt</text>
        {[rowY.poll, rowY.isr].map((y) => (
          <rect key={y} x={left} y={y - 12} width={Math.max(0, X(now) - left)} height="24" rx="4" fill="#DCE9F7" />
        ))}
        {checks.filter(visible).map((c) => (
          <g key={c}>
            <line x1={X(c)} y1={rowY.poll - 16} x2={X(c)} y2={rowY.poll + 16} stroke="#2F6FD0" strokeWidth="2.5" />
          </g>
        ))}
        {presses.filter((p) => visible(p.t) || visible(p.t + TAP)).map((p, i) => {
          const done = p.t + TAP < now
          const ok = caughtByPoll(p)
          const x = X(Math.max(p.t, t0))
          return (
            <g key={i}>
              <rect x={x} y={rowY.poll - 12} width={Math.max(2, X(Math.min(p.t + TAP, now)) - x)} height="24" fill="#F5A524" opacity="0.55" />
              {done && <text x={X(p.t) + 4} y={rowY.poll - 18} fontSize="14" fontWeight="700" fill={ok ? '#1E8E4E' : '#D13B33'}>{ok ? '✓' : '✗'}</text>}
              {[p.t, ...(debounce ? [] : p.bounces)].filter(visible).map((b, j) => (
                <g key={j}>
                  <line x1={X(b)} y1={rowY.isr - 16} x2={X(b)} y2={rowY.isr + 16} stroke="#1E8E4E" strokeWidth="2.5" />
                </g>
              ))}
              {visible(p.t) && <text x={X(p.t) + 4} y={rowY.isr - 18} fontSize="12" fontWeight="700" fill="#1E8E4E">{isrCount(p) > 1 ? `✓ ×${isrCount(p)}` : '✓'}</text>}
            </g>
          )
        })}
        <text x={left} y="168" fontSize="11" fill="#7A8592">Blue: the sketch reads the button · Orange: button held · ✗: tap missed · Green: interrupt runs</text>
      </svg>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <button type="button" className="btn btn-ghost" onClick={running ? () => setRunning(false) : begin}>{running ? 'Stop clock' : now ? 'Start again' : 'Start the clock'}</button>
        <button type="button" className="btn btn-amber" onClick={press} disabled={!running}>Tap the button</button>
        <label style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 15 }}>
          <input type="checkbox" checked={bouncy} onChange={(e) => setBouncy(e.target.checked)} /> Real, bouncy button
        </label>
        {bouncy && (
          <label style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 15 }}>
            <input type="checkbox" checked={debounce} onChange={(e) => setDebounce(e.target.checked)} /> Debounce in code
          </label>
        )}
      </div>
      <dl aria-live="polite" style={{ margin: 0, display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '6px 16px', background: 'var(--bg)', borderRadius: 12, padding: 14, fontSize: 15 }}>
        <dt className="muted">Polling noticed</dt><dd style={{ margin: 0, fontWeight: 700 }}>{pollCaught} of {settled} taps</dd>
        <dt className="muted">Interrupt ran</dt><dd style={{ margin: 0, fontWeight: 700 }}>{isrTotal} times for {presses.length} taps</dd>
      </dl>
    </section>
  )
}

export default function Interrupts() {
  return (
    <div className="page narrow">
      <div className="stack" style={{ gap: 10 }}>
        <LevelEyebrow concept={LESSON_ID} />
        <h1>Interrupts</h1>
        <p className="lead">So far your sketches have checked the button when they got round to it. An interrupt is the Arduino dropping everything the instant a pin changes, even in the middle of delay().</p>
      </div>

      <section className="stack" style={{ fontSize: 17, lineHeight: 1.65 }}>
        <p>Checking an input over and over in loop() is called <strong>polling</strong>. It works while loop() is fast. But as soon as loop() spends time on something else, like a delay(), a slow sensor or updating a screen, short events slip through the gaps.</p>
        <p>With an <strong>interrupt</strong>, the chip itself watches the pin. When it changes, the Arduino pauses whatever it’s doing, runs a function you wrote, then carries on exactly where it left off.</p>
      </section>

      <Timeline />

      <section className="stack" style={{ fontSize: 17, lineHeight: 1.65 }}>
        <h2 style={{ fontSize: 24 }}>Writing one</h2>
        <pre className="code-block">{`volatile int presses = 0;      // shared with the interrupt

void onPress() {               // your own function
  presses++;                   // short and quick
}

void setup() {
  pinMode(2, INPUT_PULLUP);
  attachInterrupt(digitalPinToInterrupt(2), onPress, FALLING);
}`}</pre>
        <p><strong>void onPress()</strong> is a function you write yourself: a named block of code. <strong>attachInterrupt</strong> connects it to pin 2. The last value says which change to react to:</p>
        <ul style={{ margin: 0, paddingLeft: 22 }}>
          <li><strong>FALLING</strong>: HIGH to LOW. With INPUT_PULLUP, that’s the moment the button is pressed.</li>
          <li><strong>RISING</strong>: LOW to HIGH, the moment it’s let go.</li>
          <li><strong>CHANGE</strong>: either way.</li>
        </ul>
        <h2 style={{ fontSize: 24 }}>Three rules</h2>
        <ul style={{ margin: 0, paddingLeft: 22 }}>
          <li><strong>Keep it short.</strong> Set a flag or note millis(), then return. No delay(), and avoid Serial.print inside it.</li>
          <li><strong>Mark shared variables volatile</strong>, so loop() always sees the latest value.</li>
          <li><strong>Debounce.</strong> Button contacts bounce, firing several times per press. Ignore presses within about 50 ms of the last: <code className="code-inline">if (millis() - lastPress &gt; 50)</code>.</li>
        </ul>
        <p>Put it to work: the <Link to="/projects/reaction-timer">Reaction timer</Link> uses an interrupt to time your press to the millisecond.</p>
      </section>

      <LessonEnd lessonId={LESSON_ID} questions={QUIZ} />
    </div>
  )
}
