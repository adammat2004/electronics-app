import { useState } from 'react'
import { Link } from 'react-router-dom'
import Lesson from '../components/Lesson'
import { Metrics, Pick, Prose, Slide, TryIt } from '../components/LessonKit'
import { WIRE } from '../components/Symbols'
import type { Question } from '../components/Quiz'

const ID = 'transformers'
const QUIZ: Question[] = [
  { text: 'A transformer has 1000 turns in and 100 turns out. You feed it 120 V AC. What comes out?', opts: ['1200 V', '12 V', '120 V'], right: 1, why: 'The voltage follows the turns: 120 × 100 ÷ 1000 = 12 V.' },
  { text: 'It steps the voltage down by ten. What happens to the current it can supply?', opts: ['It goes up by ten', 'It goes down by ten', 'Nothing'], right: 0, why: 'Power in is about equal to power out. A tenth of the voltage allows ten times the current.' },
  { text: 'What comes out if you connect a battery to the input?', opts: ['A higher DC voltage', 'Nothing, after a brief blip', 'AC'], right: 1, why: 'A steady current makes a steady field. Only a changing field pushes current through the second coil.' },
]
const NP = 1000, VP = 230

const Winding = ({ x, turns, flip }: { x: number; turns: number; flip?: boolean }) => {
  const n = Math.max(2, Math.round(turns))
  const h = 108 / n
  return <path d={`M${x} 56${Array.from({ length: n }, () => `q${flip ? -24 : 24} ${h / 2} 0 ${h}`).join('')}`} fill="none" stroke="#c8752d" strokeWidth={Math.min(5, h * .55)} />
}

export default function Transformers() {
  const [ns, setNs] = useState(500)
  const [supply, setSupply] = useState<'ac' | 'dc'>('ac')
  const [amps, setAmps] = useState(.5)
  const out = supply === 'ac' ? VP * ns / NP : 0
  const power = out * amps
  return <Lesson id={ID} goals={4} quiz={QUIZ} lead="A transformer changes one AC voltage into another using two coils that never touch. Every plug-in adapter and every electricity grid uses the idea.">
    <Prose>
      <h2>Two coils, one field</h2>
      <p>AC in the first coil (the <strong>primary</strong>) makes a magnetic field that keeps growing, shrinking and reversing. An iron core carries that field through the second coil (the <strong>secondary</strong>). The changing field pushes a voltage into every turn of wire, so more turns give more voltage.</p>
      <div className="formula">V out ÷ V in = turns out ÷ turns in<br />V in × I in ≈ V out × I out</div>
      <div className="tip danger">The 230 V side here is only on screen. Never open an adapter or connect a bare transformer to the mains. For real projects, buy a sealed low-voltage adapter.</div>
    </Prose>
    <TryIt lesson={ID} title="Wind the second coil" goals={[
      ['Turn 230 V into about 12 V.', supply === 'ac' && Math.abs(out - 12) < .4],
      ['At 12 V, supply 2 A and look at how little current the primary needs.', supply === 'ac' && Math.abs(out - 12) < .4 && amps === 2],
      ['Step the voltage up instead of down.', supply === 'ac' && out > VP],
      ['Feed it DC and see what comes out.', supply === 'dc'],
    ]}>
      <svg className="lab-diagram" viewBox="0 0 480 220" role="img" aria-label={`Transformer with ${NP} turns in and ${ns} turns out. ${VP} volts ${supply.toUpperCase()} in, ${out.toFixed(1)} volts out.`}>
        <rect x="160" y="26" width="160" height="168" rx="8" fill="#8f96a8" /><rect x="200" y="62" width="80" height="96" rx="3" fill="#f7f8fc" />
        {supply === 'ac' && <rect x="180" y="44" width="120" height="132" rx="8" fill="none" stroke="#0b37c4" strokeWidth="3" strokeDasharray="9 8" className="flow" style={{ animationDirection: 'alternate' }} />}
        <path d="M70 56H172M70 164H172M308 56H404M308 164H404" stroke={WIRE} strokeWidth="3" />
        <rect x="160" y="50" width="40" height="120" fill="#e9c9a3" opacity=".55" /><rect x="280" y="50" width="40" height="120" fill="#e9c9a3" opacity=".55" />
        <Winding x={172} turns={14} /><Winding x={308} turns={ns / NP * 14} flip />
        <circle cx="70" cy="110" r="27" fill="white" stroke={WIRE} strokeWidth="3" /><path d={supply === 'ac' ? 'M55 110Q62.500 92 70 110T85 110' : 'M56 105H84M56 115H64M66 115H74M76 115H84'} stroke="#f08a24" strokeWidth="3.5" fill="none" /><path d="M70 56V83M70 137V164" stroke={WIRE} strokeWidth="3" />
        <circle cx="404" cy="110" r="25" fill={out > 0 ? '#ffdb70' : '#e4e7ee'} stroke={WIRE} strokeWidth="3" /><path d="M404 56V85M404 135V164M388 94L420 126M420 94L388 126" stroke={WIRE} strokeWidth="3" />
        <text x="70" y="196" textAnchor="middle">{VP} V {supply.toUpperCase()}</text><text x="404" y="196" textAnchor="middle">{out.toFixed(1)} V</text>
        <text x="180" y="212" textAnchor="middle" className="small">{NP} turns</text><text x="300" y="212" textAnchor="middle" className="small">{ns} turns</text>
      </svg>
      <div className="lab-controls">
        <Slide label="Secondary turns" value={ns} min={10} max={1500} step={2} unit="" onChange={setNs} />
        <Slide label="Load current" value={amps} min={.5} max={3} step={.5} unit="A" onChange={setAmps} />
        <Pick label="Input" value={supply} options={[['ac', 'AC'], ['dc', 'DC']] as const} onChange={setSupply} />
      </div>
      <Metrics items={[['Output', `${out.toFixed(1)} V`, supply === 'dc' ? 'bad' : undefined], ['Power', `${power.toFixed(0)} W`], ['Primary current', supply === 'dc' ? 'Dangerously high' : `${(power / VP * 1000).toFixed(0)} mA`, supply === 'dc' ? 'bad' : undefined]]} />
      <p className="lab-note">{supply === 'dc' ? 'With DC the primary is just a long piece of copper wire. Too much current flows, it overheats and the fuse blows.' : 'An ideal transformer. Real ones lose a few percent as heat in the wire and the core, which is why old adapters feel warm.'}</p>
    </TryIt>
    <Prose>
      <h2>Two more reasons to use one</h2>
      <p><strong>Isolation.</strong> No wire joins the two sides, so touching one output wire of a safe low-voltage adapter doesn’t connect you to the mains.</p>
      <p><strong>Size.</strong> A faster change needs a smaller core. A phone charger chops the mains into tens of thousands of pulses a second first, so its transformer is the size of a sugar cube instead of a brick.</p>
      <p>Next, use transformers to power a village in the <Link to="/projects/power-grid">power grid</Link> project.</p>
    </Prose>
  </Lesson>
}
