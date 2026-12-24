import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Lesson from '../components/Lesson'
import { Metrics, Pick, Prose, TryIt } from '../components/LessonKit'
import type { Question } from '../components/Quiz'

const ID = 'capacitors'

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
  const [charging, setCharging] = useState(false)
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
  const flip = (charge: boolean, from = vc) => {
    setV0(from)
    setCharging(charge)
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
  return <Lesson id={ID} goals={4} quiz={QUIZ} lead="A capacitor is a tiny, very fast rechargeable store of charge. Paired with a resistor, it becomes a timer, a smoother and a filter.">
    <Prose>
      <h2>A tiny store of charge</h2>
      <p>Inside, two metal plates face each other with an insulator between them. Push current in and charge piles up on the plates, and the voltage across them rises. Capacitance is measured in <strong>farads</strong>; real parts are microfarads (µF, millionths) or nanofarads (nF).</p>
      <div className="tip">Electrolytic capacitors (the can-shaped ones) have a + and − leg, like an LED. The stripe marks −. Put them in backwards or above their voltage rating and they can burst.</div>
      <h2>Charging through a resistor</h2>
      <p>The resistor limits how fast current can flow in. At first the capacitor fills quickly; as it fills, the push gets weaker and it slows down. The time it takes depends on R × C, called the <strong>time constant</strong> (τ, “tau”), in seconds.</p>
      <div className="formula">τ = R × C = 10,000 Ω × 0.0001 F = 1 s</div>
    </Prose>
    <TryIt lesson={ID} title="Fill it, empty it, time it" goals={[
      ['Charge the capacitor past 4.9 V.', charging && vc > 4.9],
      ['Then discharge it below 0.5 V.', !charging && v0 > 4 && vc < 0.5],
      ['Choose parts with a time constant of exactly 10 seconds.', Math.abs(tau - 10) < 0.001],
      ['Choose parts that fill up in under a tenth of a second. Allow 5τ to fill.', tau * 5 < 0.1],
    ]}>
      <div className="lab-controls">
        <Pick label="Resistor" value={r} options={RS.map(x => [x, label(x)] as const)} onChange={x => { setR(x); flip(false, 0) }} />
        <Pick label="Capacitor" value={c} options={CS.map(x => [x, clabel(x)] as const)} onChange={x => { setC(x); flip(false, 0) }} />
        <button type="button" className="btn btn-primary" onClick={() => flip(!charging)}>{charging ? 'Discharge' : 'Charge'}</button>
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
      <Metrics items={[['τ = R × C', tau < 1 ? `${(tau * 1000).toFixed(0)} ms` : `${tau.toFixed(1)} s`], ['Voltage', `${vc.toFixed(2)} V`], ['Current', `${((Math.abs(target - vc) / r) * 1000).toFixed(2)} mA`]]} />
      <p>The current is biggest at the start and fades to almost nothing once the capacitor is full. A charged capacitor blocks steady (DC) current.</p>
    </TryIt>
    <Prose>
      <h2>Where you’ll meet them</h2>
      <ul>
        <li><strong>Decoupling:</strong> a 100 nF capacitor across a chip’s power pins smooths quick dips in the supply.</li>
        <li><strong>Debouncing:</strong> a capacitor across a button soaks up contact bounce (see <Link to="/theory/millis">Doing two things at once</Link>).</li>
        <li><strong>Filtering:</strong> a resistor and capacitor make a low-pass filter that smooths noisy signals, as in the <Link to="/projects/active-filter">Active low-pass filter</Link>.</li>
        <li><strong>Timing:</strong> chips like the <Link to="/theory/timer-555">555 timer</Link> use RC charging to set how fast they blink.</li>
      </ul>
    </Prose>
  </Lesson>
}
