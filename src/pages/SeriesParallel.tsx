import { useState } from 'react'
import { Link } from 'react-router-dom'
import Lesson from '../components/Lesson'
import { Choice, Metrics, Prose, Slide, TryIt } from '../components/LessonKit'
import Schematic from '../components/Schematic'
import { parallel, series, withoutR2 } from '../content/circuits'
import type { Question } from '../components/Quiz'

const ID = 'series-parallel'

const QUIZ: Question[] = [
  { text: 'Two 100 Ω resistors in series. What is the total resistance?', opts: ['50 Ω', '100 Ω', '200 Ω'], right: 2, why: 'In series, resistances add: 100 + 100 = 200 Ω.' },
  { text: 'Two 100 Ω resistors in parallel. What is the total resistance?', opts: ['50 Ω', '100 Ω', '200 Ω'], right: 0, why: 'Two equal resistors in parallel give half: two paths, so twice the current.' },
  { text: 'Christmas lights where one dead bulb turns off the whole string are wired in...', opts: ['Series', 'Parallel'], right: 0, why: 'In series there is only one path, so one break stops everything.' },
  { text: 'In a parallel circuit, each branch gets...', opts: ['The full battery voltage', 'Half the voltage', 'The same current'], right: 0, why: 'Every branch connects straight across the battery, so each sees the full voltage.' },
]

export default function SeriesParallel() {
  const [mode, setMode] = useState<'series' | 'parallel'>('series')
  const [v, setV] = useState(9)
  const [r1, setR1] = useState(220)
  const [r2, setR2] = useState(470)
  const [removed, setRemoved] = useState(false)
  const inSeries = mode === 'series'
  const result = removed ? withoutR2(mode, v, r1) : inSeries ? series(v, r1, r2) : parallel(v, r1, r2)
  const row = (r: { mA: number; volts: number }) => `${r.mA.toFixed(1)} mA, ${r.volts.toFixed(2)} V`
  return <Lesson id={ID} goals={5} quiz={QUIZ} lead="There are two ways to connect parts: one after another, or side by side. Which one you pick changes how current and voltage are shared.">
    <Prose>
      <h2>Series: one path</h2>
      <p>Parts sit one after another in a single loop. The <strong>same current</strong> flows through each, and the battery’s voltage is <strong>shared</strong> between them.</p>
      <div className="formula">R total = R1 + R2</div>
      <h2>Parallel: several paths</h2>
      <p>Each part gets its own branch across the battery. Every branch gets the <strong>full voltage</strong>, and the currents <strong>add up</strong>.</p>
      <div className="formula">R total = (R1 × R2) ÷ (R1 + R2)</div>
    </Prose>
    <TryIt lesson={ID} title="Share it out" goals={[
      ['In series, make R2 take exactly twice the voltage of R1.', !removed && inSeries && r2 === 2 * r1],
      ['In series, bring the current below 5 mA.', !removed && inSeries && result.totalMilliamps < 5],
      ['In parallel, bring the total resistance down to 100 Ω or less.', !removed && !inSeries && result.totalOhms <= 100],
      ['Remove R2 from the series circuit. Predict what happens to R1 first.', removed && inSeries],
      ['Remove R2 from the parallel circuit, and compare.', removed && !inSeries],
    ]}>
      <div className="lab-controls">
        <Choice label="Circuit type" value={mode} options={[['series', 'Series'], ['parallel', 'Parallel']] as const} onChange={setMode} />
        <label className="inline"><input type="checkbox" checked={removed} onChange={e => setRemoved(e.target.checked)} />Remove R2</label>
      </div>
      <div style={{ background: 'var(--bg)', borderRadius: 5, padding: 12 }}>
        <Schematic {...{ mode, r1, r2, result }} volts={v} open={removed} />
      </div>
      <div className="lab-controls">
        <Slide label="Battery" value={v} min={1} max={12} step={0.5} unit="V" onChange={setV} />
        <Slide label="R1" value={r1} min={100} max={1000} step={10} unit="Ω" onChange={setR1} />
        <Slide label="R2" value={r2} min={100} max={1000} step={10} unit="Ω" onChange={setR2} />
      </div>
      <div className="side-by-side"><Metrics items={[
        ['Total resistance', Number.isFinite(result.totalOhms) ? `${result.totalOhms.toFixed(0)} Ω` : 'No path'],
        ['Total current', `${result.totalMilliamps.toFixed(1)} mA`],
        ['R1', row(result.r1)], [removed ? 'Gap at R2' : 'R2', row(result.r2)],
      ]} /></div>
      <p className="verdict" role="status">{removed
        ? inSeries ? 'The only path is broken, so everything stops, R1 included.' : 'R1 still has its own path across the battery, so it carries on as if nothing had happened.'
        : inSeries ? 'The bigger resistor takes the bigger share of the voltage. Adding resistance in series always lowers the current.'
        : 'The total resistance is always smaller than the smallest branch. More paths means more current.'}</p>
    </TryIt>
    <Prose>
      <h2>Where you’ll see this</h2>
      <p>The Blink project is a <strong>series</strong> circuit: pin 13, resistor, LED and ground in one loop, so the resistor limits the LED’s current. When you add more LEDs, as in the <Link to="/projects/traffic-light">Traffic light</Link>, each gets its <strong>own</strong> resistor on its own pin. That keeps them independent. The sockets in your home are in parallel for the same reason.</p>
    </Prose>
  </Lesson>
}
