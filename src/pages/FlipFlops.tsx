import { useState } from 'react'
import { Link } from 'react-router-dom'
import Lesson from '../components/Lesson'
import { Metrics, Prose, TryIt } from '../components/LessonKit'
import Plot from '../components/Plot'
import type { Question } from '../components/Quiz'

const ID = 'flip-flops'
const QUIZ: Question[] = [
  { text: 'When does a D flip-flop copy its input?', opts: ['Whenever D changes', 'At the moment the clock rises', 'All the time'], right: 1, why: 'Between clock edges it ignores D completely.' },
  { text: 'A flip-flop toggles on every clock pulse. The clock runs at 1000 Hz. How fast does its output run?', opts: ['500 Hz', '1000 Hz', '2000 Hz'], right: 0, why: 'It needs two pulses for one full cycle: one to go up and one to come down.' },
  { text: 'How many different numbers fit in 8 flip-flops?', opts: ['8', '16', '256'], right: 2, why: 'Each one doubles the count: 2 × 2 × 2 × 2 × 2 × 2 × 2 × 2 = 256.' },
]

export default function FlipFlops() {
  const [d, setD] = useState(false)
  const [log, setLog] = useState<{ d: boolean; clk: boolean; q: boolean }[]>([{ d: false, clk: false, q: false }])
  const [ignored, setIgnored] = useState(false)
  const [toggle, setToggle] = useState(false)
  const [pulses, setPulses] = useState(0)
  const q = log.at(-1)!.q
  const push = (...items: { d: boolean; clk: boolean; q: boolean }[]) => setLog([...log, ...items].slice(-15))
  const flipD = () => {
    if (toggle) return
    setD(!d)
    if (!d !== q) setIgnored(true)
    push({ d: !d, clk: false, q })
  }
  const clock = () => {
    const input = toggle ? !q : d
    push({ d: input, clk: true, q: input }, { d: toggle ? !input : input, clk: false, q: input })
    if (toggle) setPulses(pulses + 1)
  }
  const line = (pick: (x: typeof log[number]) => boolean, base: number): [number, number][] => log.flatMap((x, i) => [[i, base + +pick(x) * .7], [i + 1, base + +pick(x) * .7]] as [number, number][])
  return <Lesson id={ID} goals={4} quiz={QUIZ} lead="Logic gates answer straight away and forget. To count, store a number or run a program, a circuit has to remember. A flip-flop remembers one bit.">
    <Prose>
      <h2>From latch to flip-flop</h2>
      <p>Cross two gates so that each one’s output feeds the other’s input, and they hold each other in place. That’s a <strong>latch</strong>: set it, let go, and it stays set.</p>
      <p>A <strong>D flip-flop</strong> adds a clock. It looks at its input D only at the instant the clock rises, and holds that value on its output Q until the next rise. It’s like a camera: the picture shows the moment the shutter clicked, whatever happens afterwards.</p>
    </Prose>
    <TryIt lesson={ID} title="Take a snapshot" goals={[
      ['Change D and check that Q ignores it.', ignored],
      ['Pulse the clock to store a 1.', !toggle && q],
      ['Store a 0 again.', !toggle && log.some(x => x.q) && !q],
      ['Connect D to the opposite of Q and pulse the clock 4 times. Q runs at half the speed.', toggle && pulses >= 4],
    ]}>
      <Plot x={[0, 15]} y={[0, 3]} xTicks={[[0, 'Earlier'], [15, 'Now']]} yTicks={[[.35, 'Q'], [1.35, 'clk'], [2.35, 'D']]} label={`Timing diagram. D is ${+(toggle ? !q : d)}, Q is ${+q}.`}
        lines={[{ label: 'D, the input', color: '#7fa0ff', points: line(x => x.d, 2.1) }, { label: 'Clock', color: '#fbbe68', points: line(x => x.clk, 1.1) }, { label: 'Q, the stored bit', color: '#50efc7', points: line(x => x.q, .1) }]} />
      <div className="switch-row">
        <button type="button" aria-pressed={toggle ? !q : d} disabled={toggle} onClick={flipD} aria-label={`D is ${+d}`}><b>{+(toggle ? !q : d)}</b>D</button>
        <button type="button" onClick={clock}><b>⎍</b>Pulse the clock</button>
      </div>
      <div className="lab-controls"><label className="inline"><input type="checkbox" checked={toggle} onChange={e => { setToggle(e.target.checked); setPulses(0) }} />Connect D to the opposite of Q</label></div>
      <Metrics items={[['D', `${+(toggle ? !q : d)}`], ['Q', `${+q}`, 'good'], ['Clock pulses', toggle ? `${pulses}` : '–']]} />
    </TryIt>
    <Prose>
      <h2>What you can build</h2>
      <ul>
        <li><strong>Registers.</strong> Eight flip-flops on one clock hold a byte. Your Arduino’s pins are controlled by registers like this.</li>
        <li><strong>Shift registers.</strong> Each flip-flop’s output feeds the next one’s input, so bits march along one step per clock. That’s the <Link to="/projects/shift-register">74HC595</Link>.</li>
        <li><strong>Counters and dividers.</strong> A flip-flop fed with its own opposite runs at half speed. Chain them to count.</li>
        <li><strong>Memory.</strong> The Uno’s 2 KB of working memory is about 16,000 latches. They all forget when the power goes. Flash memory traps electrons instead, so it keeps your sketch.</li>
      </ul>
      <p>Try each one in the <Link to="/projects/bit-memory">one-bit memory lab</Link>.</p>
    </Prose>
  </Lesson>
}
