import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import LevelEyebrow from '../components/LevelEyebrow'
import LessonEnd from '../components/LessonEnd'
import type { Question } from '../components/Quiz'
import '../labs/labs.css'

const LESSON_ID = 'capacitors'

const QUIZ: Question[] = [
  { text: 'A 10 kΩ resistor charges a 100 µF capacitor. What is the time constant RC?', opts: ['1 second', '10 seconds', '0.1 seconds'], right: 0, why: '10,000 Ω × 0.0001 F = 1 s.' },
  { text: 'After one time constant, how charged is the capacitor?', opts: ['About 63%', '100%', '50%'], right: 0, why: 'It covers 63% of the remaining gap in each time constant. After about 5 time constants it’s practically full.' },
  { text: 'You double the resistor. What happens to charging?', opts: ['It takes twice as long', 'It is twice as fast', 'No change'], right: 0, why: 'A bigger resistor lets less current through, so the capacitor fills more slowly. RC doubles.' },
  { text: 'Why put a 100 nF capacitor next to a chip’s power pins?', opts: ['To smooth out quick dips in the supply', 'To make the chip faster', 'To store the program'], right: 0, why: 'It acts as a tiny local reservoir, covering the quick bursts of current the chip needs. This is called decoupling.' },
]

const RS = [1000, 10000, 100000]
const CS = [10e-6, 100e-6, 1000e-6]
const label = (r: number) => (r >= 1000 ? `${r / 1000} kΩ` : `${r} Ω`)
const clabel = (c: number) => `${Math.round(c * 1e6)} µF`
const V = 5

export default function Capacitors() {
  const [r, setR] = useState(10000)
  const [c, setC] = useState(100e-6)
  const [charging, setCharging] = useState(true)
  const [t, setT] = useState(0) // seconds since the switch flipped
  const [v0, setV0] = useState(0) // voltage when it flipped
  const start = useRef(0)
  const tau = r * c
  useEffect(() => {
    start.current = performance.now()
    const id = setInterval(() => setT((performance.now() - start.current) / 1000), 30)
    return () => clearInterval(id)
  }, [])
  const target = charging ? V : 0
  const vc = target + (v0 - target) * Math.exp(-t / tau)
  const flip = (charge: boolean) => {
    setV0(vc)
    setCharging(charge)
    start.current = performance.now()
    setT(0)
  }
  const pick = (nr: number, nc: number) => {
    setR(nr)
    setC(nc)
    setV0(0)
    setCharging(true)
    start.current = performance.now()
    setT(0)
  }
  // Charging curve from empty, for the graph: 0 to 5 tau.
  const W = 460
  const H = 150
  const curve = Array.from({ length: 61 }, (_, i) => {
    const x = (i / 60) * W
    const y = H - (1 - Math.exp(-(i / 60) * 5)) * H
    return `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`
  }).join('')
  const pct = vc / V
  return (
    <div className="page narrow">
      <div className="stack" style={{ gap: 10 }}>
        <LevelEyebrow concept={LESSON_ID} />
        <h1>Capacitors</h1>
        <p className="lead">A capacitor is a tiny, very fast rechargeable store of charge. Paired with a resistor, it becomes a timer, a smoother and a filter.</p>
      </div>

      <section className="stack" style={{ fontSize: 17, lineHeight: 1.65 }}>
        <p>Inside, two metal plates face each other with an insulator between them. Push current in and charge piles up on the plates, and the voltage across them rises. Capacitance is measured in <strong>farads</strong>; real parts are microfarads (µF, millionths) or nanofarads (nF).</p>
        <div className="tip">Electrolytic capacitors (the can-shaped ones) have a + and − leg, like an LED. The stripe marks −. Put them in backwards or above their voltage rating and they can burst.</div>
        <h2 style={{ fontSize: 24 }}>Charging through a resistor</h2>
        <p>The resistor limits how fast current can flow in. At first the capacitor fills quickly; as it fills, the push gets weaker and it slows down. The time it takes depends on R × C, called the <strong>time constant</strong> (τ, “tau”), in seconds.</p>
      </section>

      <section className="card stack" style={{ gap: 18 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
          <h2 style={{ fontSize: 22 }}>Charge it up</h2>
          <span className="pill teal">Interactive</span>
        </div>
        <div className="lab-controls">
          <label>Resistor<select value={r} onChange={(e) => pick(Number(e.target.value), c)}>{RS.map((x) => <option key={x} value={x}>{label(x)}</option>)}</select></label>
          <label>Capacitor<select value={c} onChange={(e) => pick(r, Number(e.target.value))}>{CS.map((x) => <option key={x} value={x}>{clabel(x)}</option>)}</select></label>
          <button className={`btn ${charging ? 'btn-ghost' : 'btn-primary'}`} onClick={() => flip(!charging)}>{charging ? 'Discharge' : 'Charge'}</button>
        </div>
        <svg viewBox={`-40 -14 ${W + 60} ${H + 44}`} role="img" aria-label={`Capacitor voltage ${vc.toFixed(2)} volts, ${Math.round(pct * 100)} percent full, ${charging ? 'charging' : 'discharging'}. Time constant ${tau.toFixed(2)} seconds.`} style={{ width: '100%', height: 'auto' }}>
          <line x1="0" y1={H} x2={W} y2={H} stroke="#D9DEE4" />
          <line x1="0" y1="0" x2="0" y2={H} stroke="#D9DEE4" />
          {[1, 2, 3, 4, 5].map((k) => <g key={k}>
            <line x1={(k / 5) * W} x2={(k / 5) * W} y1="0" y2={H} stroke="#EEF0F4" />
            <text x={(k / 5) * W} y={H + 18} textAnchor="middle" fontSize="12" fill="#4A5361">{k}τ</text>
          </g>)}
          <line x1="0" x2={W} y1={H - 0.632 * H} y2={H - 0.632 * H} stroke="#F5A524" strokeDasharray="5 4" />
          <text x={W} y={H - 0.632 * H - 5} textAnchor="end" fontSize="12" fill="#9A5B00" fontWeight="700">63% after 1τ</text>
          <text x="-8" y="4" textAnchor="end" fontSize="12" fill="#4A5361">5 V</text>
          <text x="-8" y={H + 4} textAnchor="end" fontSize="12" fill="#4A5361">0 V</text>
          <path d={curve} fill="none" stroke="#0b37c4" strokeWidth="3" opacity={charging ? 1 : 0.35} />
          {charging && v0 === 0 && <circle cx={Math.min(t / tau / 5, 1) * W} cy={H - pct * H} r="7" fill="#0b37c4" />}
          <rect x={W + 8} y={H - pct * H} width="10" height={pct * H} fill="#0b37c4" opacity="0.5" />
        </svg>
        <dl className="lab-metrics" aria-live="polite">
          <div><dt>τ = R × C</dt><dd>{tau < 1 ? `${(tau * 1000).toFixed(0)} ms` : `${tau.toFixed(1)} s`}</dd></div>
          <div><dt>Voltage</dt><dd>{vc.toFixed(2)} V</dd></div>
          <div><dt>Current</dt><dd>{((Math.abs(target - vc) / r) * 1000).toFixed(2)} mA</dd></div>
        </dl>
        <p className="muted" style={{ fontSize: 14, margin: 0 }}>Notice the current is biggest at the start and fades to almost nothing once the capacitor is full: a charged capacitor blocks steady (DC) current.</p>
      </section>

      <section className="stack" style={{ fontSize: 17, lineHeight: 1.65 }}>
        <h2 style={{ fontSize: 24 }}>Where you’ll meet them</h2>
        <ul style={{ margin: 0, paddingLeft: 22 }}>
          <li><strong>Decoupling:</strong> a 100 nF capacitor across a chip’s power pins smooths quick dips in the supply.</li>
          <li><strong>Debouncing:</strong> a capacitor across a button soaks up contact bounce (see <Link to="/theory/millis">Doing two things at once</Link>).</li>
          <li><strong>Filtering:</strong> a resistor and capacitor make a low-pass filter that smooths noisy signals, as in the <Link to="/projects/active-filter">Active low-pass filter</Link>.</li>
          <li><strong>Timing:</strong> chips like the 555 timer use RC charging to set how fast they blink.</li>
        </ul>
      </section>

      <LessonEnd lessonId={LESSON_ID} questions={QUIZ} />
    </div>
  )
}
