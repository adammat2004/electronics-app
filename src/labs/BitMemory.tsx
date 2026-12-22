import Lab, { type Experiment } from './Lab'
import { useExperiment } from './useExperiment'
import { Metrics, Pick } from '../components/LessonKit'
import { WIRE } from '../components/Symbols'

type Circuit = 'latch' | 'flipflop' | 'register' | 'counter'
interface Memory {
  circuit: Circuit
  latch: boolean
  /** The latch has been set and then left alone. */
  held: boolean
  forgot: boolean
  d: boolean
  q: boolean
  /** What the learner has seen the flip-flop do. */
  ignored: boolean
  copied: boolean
  inputs: number
  stored: number
  count: number
  clocks: number
  reset: 'none' | '8' | '10' | '12'
  wrapped: number
}
const INITIAL: Memory = { circuit: 'latch', latch: false, held: false, forgot: false, d: false, q: false, ignored: false, copied: false, inputs: 0, stored: 0, count: 0, clocks: 0, reset: 'none', wrapped: 0 }
const ON = '#7C5CFC'
const bits = (n: number) => [3, 2, 1, 0].map(i => n >> i & 1)

function Lamp({ x, y, on, label }: { x: number; y: number; on: boolean; label: string }) {
  return <g transform={`translate(${x} ${y})`}>
    {on && <circle r="27" fill="#ffb02e" opacity=".3" />}
    <circle r="16" fill={on ? '#ffb02e' : '#5d4637'} stroke={on ? '#f08a24' : '#3b2c22'} strokeWidth="3" />
    <text y="38" textAnchor="middle">{label} = {on ? 1 : 0}</text>
  </g>
}
const Box = ({ x, y, w, h, children }: { x: number; y: number; w: number; h: number; children?: React.ReactNode }) => <g transform={`translate(${x} ${y})`}>
  <rect width={w} height={h} rx="8" fill="#fff" stroke={WIRE} strokeWidth="3" />{children}
</g>

function Diagram({ s }: { s: Memory }) {
  const lit = (on: boolean) => on ? ON : WIRE
  if (s.circuit === 'latch') return <svg className="lab-diagram wide-text" viewBox="0 0 480 220" role="img" aria-label={`Two NOR gates feeding each other. Q is ${+s.latch}.`}>
    <g fill="none" strokeWidth="3.5" strokeLinejoin="round">
      <path d="M80 50H190M80 170H190" stroke={WIRE} />
      <path d="M288 62H390M330 62V96L160 124V148H190" stroke={lit(s.latch)} />
      <path d="M288 158H360M330 158V124L160 96V74H190" stroke={lit(!s.latch)} />
    </g>
    {[62, 158].map(y => <g key={y} transform={`translate(188 ${y - 28})`}><path d="M0 0Q45 0 84 28Q45 56 0 56Q18 28 0 0Z" fill="#fff" stroke={WIRE} strokeWidth="3" /><circle cx="92" cy="28" r="7" fill="#fff" stroke={WIRE} strokeWidth="3" /><text x="40" y="34" textAnchor="middle">NOR</text></g>)}
    <text x="70" y="56" textAnchor="end">Reset</text><text x="70" y="176" textAnchor="end">Set</text>
    <Lamp x={410} y={62} on={s.latch} label="Q" /><text x="368" y="164">Q̅ = {+!s.latch}</text>
  </svg>
  if (s.circuit === 'flipflop') return <svg className="lab-diagram wide-text" viewBox="0 0 480 220" role="img" aria-label={`A D flip-flop. D is ${+s.d}, Q is ${+s.q}.`}>
    <g fill="none" strokeWidth="3.5"><path d="M90 70H190" stroke={lit(s.d)} /><path d="M90 150H190" stroke={WIRE} /><path d="M310 70H390" stroke={lit(s.q)} /></g>
    <Box x={190} y={30} w={120} h={150}><text x="14" y="46">D</text><text x="106" y="46" textAnchor="end">Q</text><path d="M0 108L18 120L0 132" fill="none" stroke={WIRE} strokeWidth="3" /><text x="26" y="126" className="small">clock</text></Box>
    <text x="80" y="76" textAnchor="end">D = {+s.d}</text><path d="M34 162H52V138H72V162" fill="none" stroke={WIRE} strokeWidth="3" />
    <Lamp x={410} y={70} on={s.q} label="Q" />
  </svg>
  const register = s.circuit === 'register'
  const value = register ? s.stored : s.count
  return <svg className="lab-diagram wide-text" viewBox="0 0 480 230" role="img" aria-label={`${register ? 'Four flip-flops sharing a clock' : 'Four flip-flops in a counter'}. They hold ${bits(value).join('')}, which is ${value}.`}>
    <path d={register ? 'M30 190H414M80 190V152M184 190V152M288 190V152M392 190V152' : 'M450 130H428'} fill="none" stroke={WIRE} strokeWidth="3" />
    {bits(value).map((on, i) => {
      const x = 44 + i * 104
      return <g key={i}>
        <path d={`M${x + 36} 80V58`} stroke={lit(!!on)} strokeWidth="3.5" />
        {register && <><path d={`M${x + 14} 172V152`} stroke={lit(!!bits(s.inputs)[i])} strokeWidth="3.5" /><text x={x + 14} y="186" textAnchor="middle" style={{ fill: '#4c33c8' }}>{bits(s.inputs)[i]}</text></>}
        {!register && i < 3 && <path d={`M${x + 104} 130H${x + 72}`} stroke={lit(!!bits(value)[i + 1])} strokeWidth="3.5" />}
        <Box x={x} y={80} w={72} h={72}><text x="36" y="42" textAnchor="middle">{on}</text></Box>
        <Lamp x={x + 36} y={38} on={!!on} label="" />
        <text x={x + 36} y={register ? 214 : 176} textAnchor="middle" className="small">Q{3 - i} ({8 >> i})</text>
      </g>
    })}
    {!register && <text x="240" y="214" textAnchor="middle" className="small">Each flip-flop flips when the one to its right falls from 1 to 0.</text>}
  </svg>
}

export default function BitMemory() {
  const [s, change, reset] = useExperiment('bit-memory', INITIAL)
  const pulse = () => {
    if (s.circuit === 'flipflop') change({ q: s.d, copied: s.copied || (s.ignored && s.q !== s.d) })
    else if (s.circuit === 'register') change({ stored: s.inputs })
    else {
      const limit = s.reset === 'none' ? 16 : Number(s.reset)
      const next = s.count + 1 >= limit ? 0 : s.count + 1
      change({ count: next, clocks: s.clocks + 1, wrapped: next === 0 ? s.count : s.wrapped })
    }
  }
  const need = (circuit: Circuit, name: string) => s.circuit === circuit ? null : `Choose ${name} in the Circuit menu.`
  const steps: Experiment[] = [
    {
      title: 'A circuit that remembers',
      body: 'Logic gates forget the moment their inputs change. Feed two NOR gates into each other and something new happens: each one holds the other in place. That is a latch, and it stores one bit.',
      task: 'Press Set, let go, and check that Q stays at 1. Then press Reset.',
      hint: 'Press each button once. The latch keeps its value between presses.',
      error: need('latch', 'Latch') ?? (!s.held ? 'Press Set to store a 1.' : !s.forgot ? 'Q is still 1 although you let go. Now press Reset.' : null),
      success: 'You wrote a bit and it stayed after you let go. Take the power away, though, and it’s gone.',
    },
    {
      title: 'Only when I say so',
      body: 'A D flip-flop has a data input and a clock input. It copies D to Q only at the instant the clock goes from LOW to HIGH. The rest of the time D can do what it likes.',
      task: 'Change D and see that Q ignores it. Then pulse the clock.',
      hint: 'Click D first, look at Q, then click Pulse the clock.',
      error: need('flipflop', 'D flip-flop') ?? (!s.ignored ? 'Change D without touching the clock.' : !s.copied ? 'Q hasn’t moved. Now pulse the clock.' : null),
      success: 'Every part of a computer waits for the same clock edge, so nothing reads a value while it’s still changing.',
    },
    {
      title: 'Store a number',
      body: 'Put four flip-flops side by side on one clock and you have a 4-bit register. All four bits are saved at the same instant. The 74HC595 has two sets of eight.',
      task: 'Store the number 10, which is 1010 in binary.',
      hint: 'Switch on the inputs worth 8 and 2, then pulse the clock.',
      error: need('register', '4-bit register') ?? (s.stored !== 10 ? s.inputs === 10 ? 'The inputs say 10, but nothing is stored yet. Pulse the clock.' : `The register holds ${s.stored}. Set the inputs to 1010 and pulse the clock.` : null),
      success: 'A processor’s registers work like this, only wider: 32 or 64 bits on each clock tick.',
    },
    {
      title: 'Make it count',
      body: 'If a flip-flop’s input is the opposite of its output, it flips on every clock pulse, so its output runs at half the clock’s speed. Chain four of them and they count in binary.',
      task: 'Pulse the clock until the counter shows 5.',
      hint: 'Five is 0101. Watch how each light changes half as often as the one on its right.',
      error: need('counter', 'Counter') ?? (s.count !== 5 ? `The counter shows ${s.count}.` : null),
      success: 'Dividing by two is how a digital watch turns a 32,768 Hz crystal into one tick a second: 15 flip-flops in a row.',
    },
    {
      title: 'Count like a human',
      body: 'Left alone, four bits count to 15 and start again. For a display you want 0 to 9. An AND gate can spot a chosen number and reset the counter the instant it appears.',
      task: 'Choose when to reset so that the counter goes from 9 back to 0. Then pulse it past 9.',
      hint: 'The number that triggers the reset never stays long enough to see. It has to be one more than the last number you want.',
      error: need('counter', 'Counter') ?? (s.reset === 'none' ? 'Choose a number for the reset.' : s.wrapped !== 9 || s.reset !== '10' ? s.reset === '10' ? `The counter shows ${s.count}. Keep pulsing until it goes past 9.` : `With a reset at ${s.reset} the last number shown is ${Number(s.reset) - 1}.` : null),
      success: 'Ten is 1010, so the AND gate only needs to watch Q3 and Q1. Chips such as the 74HC390 count in tens like this.',
    },
  ]
  return <Lab id="bit-memory" steps={steps} reset={reset} hardware={<>
    <p>Build the 4-bit counter with a 74HC393 chip, which has two of them inside.</p>
    <ol>
      <li>Parts: a 74HC393, four LEDs, four 1 kΩ resistors, a push button, a 10 kΩ resistor, 1 µF and 100 nF capacitors and a 5 V supply such as the Arduino’s 5V pin.</li>
      <li>Pin 14 goes to 5 V and pin 7 to ground. Put the 100 nF capacitor between them.</li>
      <li>Pins 3, 4, 5 and 6 are Q0 to Q3. Give each one a 1 kΩ resistor and an LED to ground.</li>
      <li>Pin 1 is the clock. Join it to 5 V through 10 kΩ and to ground through the button, with 1 µF across the button to calm its bounce.</li>
      <li>Pin 2 is the reset. Join it to ground to count to 15. The unused inputs, pins 12 and 13, go to ground too.</li>
    </ol>
    <p>The count goes up when you press, because this chip counts falling edges. To count to 9, feed Q1 and Q3 through an AND gate such as a 74HC08 into pin 2 instead of ground.</p>
  </>}>
    <Diagram s={s} />
    <div className="lab-controls">
      <Pick label="Circuit" value={s.circuit} options={[['latch', 'Latch'], ['flipflop', 'D flip-flop'], ['register', '4-bit register'], ['counter', 'Counter']] as const} onChange={circuit => change({ circuit })} />
      {s.circuit === 'counter' && <Pick label="Reset at" value={s.reset} options={[['none', 'Never'], ['8', '8'], ['10', '10'], ['12', '12']] as const} onChange={reset => change({ reset, count: 0, wrapped: 0 })} />}
    </div>
    <div className="switch-row">
      {s.circuit === 'latch' && <>
        <button type="button" onClick={() => change({ latch: true, held: true, forgot: false })}><b>S</b>Set</button>
        <button type="button" onClick={() => change({ latch: false, forgot: s.latch && s.held })}><b>R</b>Reset</button>
      </>}
      {s.circuit === 'flipflop' && <button type="button" aria-pressed={s.d} aria-label={`D is ${+s.d}`} onClick={() => change({ d: !s.d, ignored: true })}><b>{+s.d}</b>D</button>}
      {s.circuit === 'register' && bits(s.inputs).map((on, i) => <button key={i} type="button" aria-pressed={!!on} aria-label={`Input worth ${8 >> i} is ${on}`} onClick={() => change({ inputs: s.inputs ^ 8 >> i })}><b>{on}</b>{8 >> i}</button>)}
      {s.circuit !== 'latch' && <button type="button" onClick={pulse}><b>⎍</b>Pulse the clock</button>}
    </div>
    <Metrics items={s.circuit === 'latch' ? [['Q', `${+s.latch}`], ['Q̅', `${+!s.latch}`], ['Bits stored', '1']]
      : s.circuit === 'flipflop' ? [['D', `${+s.d}`], ['Q', `${+s.q}`], ['Bits stored', '1']]
        : [['Binary', bits(s.circuit === 'register' ? s.stored : s.count).join('')], ['Decimal', `${s.circuit === 'register' ? s.stored : s.count}`], ['Bits stored', '4']]} />
    <p className="lab-note">The lights show 1 for on. A real button bounces, so a counter wired straight to one would jump by several at a time.</p>
  </Lab>
}
