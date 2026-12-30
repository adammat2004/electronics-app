import Lab, { type Experiment } from './Lab'
import { useExperiment } from './useExperiment'
import Lut from '../components/Lut'
import Traces from '../components/Traces'
import { Metrics, Slide, Tick } from '../components/LessonKit'
import { runChip } from '../sim/embedded'

const zeros = (n: number) => Array<number>(n).fill(0)
const INITIAL = { s1: zeros(8), s0: zeros(8), red: zeros(4), amber: zeros(4), green: zeros(4), memory: zeros(8), button: false, remember: false, divide: 5 }
const TICKS = 16, CLOCK = 32768, PRESS = 5
const LAMP = [['red', '#ff5a4d'], ['amber', '#fbbe68'], ['green', '#50efc7']] as const

export default function ChipDesigner() {
  const [s, change, reset] = useExperiment('chip-designer', INITIAL)
  const { button, remember, divide } = s
  // Without the button the call input is tied high, so only the lower half of each table is used.
  const small = (table: number[]) => table.slice(4)
  const spread = (half: number[]) => [...half, ...half]
  const at = (options: { button: boolean; remember: boolean }, pressed: (t: number) => boolean) => runChip(s, TICKS, { ...options, pressed })
  const tap = (t: number) => t === PRESS, always = () => true, never = () => false
  const shown = at({ button, remember }, button ? tap : always)
  const states = (run: typeof shown) => run.map(x => x.state)
  const free = states(at({ button: false, remember: false }, always))
  const counts = free.every((v, t) => v === t % 4)
  const lamps = s.red.join('') === '1000' && s.green.join('') === '0110' && s.amber.join('') === '0001'
  const seconds = 2 ** divide / CLOCK
  const lampError = !lamps ? 'Check each state: 0 is red, 1 and 2 are green, 3 is amber. Only one lamp at a time.' : null
  const waits = (() => {
    const quiet = states(at({ button: true, remember: false }, never)), held = states(at({ button: true, remember: false }, always))
    return quiet.slice(2).every(v => v === 2) && held.every((v, t) => v === t % 4)
  })()
  const buttonError = !button ? 'Connect the button.' : lampError ?? (!waits ? 'With nobody waiting it must reach state 2 and stay there. With the button pressed it must carry on to 3, then 0.' : null)
  const remembered = (() => {
    const one = states(at({ button: true, remember: true }, t => t === 1)), none = states(at({ button: true, remember: true }, never))
    return one.includes(3) && one.slice(6).filter(v => v === 3).length === 0 && none.slice(2).every(v => v === 2)
  })()
  const steps: Experiment[] = [
    {
      title: 'Count to four',
      body: 'A traffic light is a loop of four states: red, green, green, amber. Two flip-flops hold the state as a 2-bit number, S1 and S0. On each clock tick they load whatever their lookup tables say comes next.',
      task: 'Fill in the two “next” tables so that the state goes 0, 1, 2, 3 and back to 0.',
      hint: 'After 00 comes 01, after 01 comes 10, after 10 comes 11 and after 11 comes 00. The first digit of each answer goes in Next S1 and the second in Next S0.',
      error: counts ? null : `It goes ${free.slice(0, 6).join(', ')}. Look at the row for the current state and enter the next one.`,
      success: 'That’s a state machine: some memory, and a table that says what follows. Nearly every digital chip is built from them.',
    },
    {
      title: 'Light the lamps',
      body: 'The outputs only depend on the state. State 0 is red, 1 and 2 are both green so that it lasts twice as long, and 3 is amber.',
      task: 'Program the three lamp tables. Exactly one lamp must be on in every state.',
      hint: 'Red is 1 only in row 00. Green is 1 in rows 01 and 10. Amber is 1 only in row 11.',
      error: button ? 'Disconnect the button for this step.' : counts ? lampError : 'First get the state to count 0, 1, 2, 3 again.',
      success: 'All three tables work at the same instant, in a few billionths of a second. Nothing takes turns.',
    },
    {
      title: 'Slow it down',
      body: 'The board’s clock ticks 32,768 times a second, the same as in a watch. A chain of flip-flops divides it: each one halves the speed. At the moment the lights are a blur.',
      task: 'Add flip-flops until each state lasts between 3 and 5 seconds.',
      hint: '15 flip-flops divide 32,768 down to one tick a second. Each one more doubles the time.',
      error: seconds < 3 || seconds > 5 ? `Each state lasts ${seconds < .01 ? `${(seconds * 1000).toFixed(1)} ms` : `${seconds} seconds`}.` : null,
      success: '2¹⁷ is 131,072 ticks, which is 4 seconds. That’s why watches use 32,768: it halves neatly all the way down to 1.',
    },
    {
      title: 'Wait for someone',
      body: 'On a quiet road the light should stay green until somebody presses the button at the crossing. The button becomes a third input to both “next” tables, so they grow to eight rows.',
      task: 'Connect the button. Stay in state 2 while it’s 0, and carry on to 3 when it’s 1. The other states ignore the button.',
      hint: 'Only one row changes. In row 0 1 0 the next state should be 10 again: Next S1 is 1 and Next S0 is 0.',
      error: buttonError ?? (remember ? 'Turn the memory off for this step.' : null),
      success: 'One changed bit gave the machine a decision to make. In this run, someone holds the button for a single tick.',
    },
    {
      title: 'Remember the press',
      body: 'If you tap the button just before state 2, nothing happens. Your press is over by the time it matters. The chip needs one more flip-flop to remember it until the light turns red.',
      task: 'Program the memory’s table. It becomes 1 when the button is pressed, stays 1, and clears once the light is red.',
      hint: 'If Button is 1, answer 1. If Button is 0 and Saved is 1, answer 1 only while Red is 0. Everything else is 0.',
      error: buttonError ?? (!remember ? 'Turn on the memory.' : seconds < 3 || seconds > 5 ? 'Keep each state between 3 and 5 seconds.' : !remembered ? 'A short tap at any moment must lead to exactly one red light. After that it waits in state 2 again.' : null),
      success: `A complete chip: 6 lookup tables and ${divide + 3} flip-flops. There’s no processor and no program to crash.`,
    },
  ]
  const wave = (f: (x: typeof shown[number]) => number) => shown.map((x, t) => [t, f(x)] as [number, number])
  const three = ['Button', 'S1', 'S0'], two = ['S1', 'S0']
  return <Lab id="chip-designer" steps={steps} reset={reset} hardware={<>
    <p>You need a small FPGA board such as an iCEstick, iCEBreaker or Tang Nano, three LEDs with 330 Ω resistors, and a button. The free tools are Yosys and nextpnr. Icarus Verilog lets you simulate it first.</p>
    <ol>
      <li>Describe the state machine. The tools fill in the lookup tables for you:
        <pre className="http">{`always @(posedge tick)\n  case (state)\n    0: state <= 1;                // red\n    1: state <= 2;                // green\n    2: state <= saved ? 3 : 2;    // green, waiting\n    3: state <= 0;                // amber\n  endcase\n\nassign red   = (state == 0);\nassign green = (state == 1) | (state == 2);\nassign amber = (state == 3);`}</pre>
      </li>
      <li>Your board’s clock is probably 12 or 27 MHz, so work out how many flip-flops you need to divide it to one tick every few seconds.</li>
      <li>Pass the button through two flip-flops before you use it. It can change at any moment, and a flip-flop that’s caught in the act can take a while to settle.</li>
      <li>Look at the tool’s report, and compare the number of lookup tables it used with yours.</li>
    </ol>
  </>}>
    <Traces rows={[{ label: 'State', blocks: shown.map((x, t) => ({ from: t, to: t + .96, text: String(x.state), tone: 'dim' as const })) }, ...LAMP.map(([id, color]) => ({ label: id[0].toUpperCase() + id.slice(1), color, steps: wave(x => x[id]) })), ...(button ? [{ label: 'Button', color: '#fff', steps: wave(x => x.button) }] : []), ...(remember ? [{ label: 'Saved', color: '#9db7ff', steps: wave(x => x.saved) }] : [])]}
      end={TICKS} ticks={[[0, '0'], [4, '4'], [8, '8'], [12, '12'], [16, '16 ticks']]} label={`The state over 16 ticks: ${states(shown).join(', ')}.`} />
    <div className="lab-controls">
      <Tick label="Connect the button" checked={button} onChange={v => change({ button: v, remember: v && remember })} />
      <Tick label="Remember the press" checked={remember} onChange={v => change({ remember: v, button: v || button })} />
      <Slide label="Clock divider" value={divide} min={5} max={20} text={`${divide} flip-flops`} onChange={v => change({ divide: v })} />
    </div>
    <div className="lut-row">
      <Lut name="Next S1" inputs={button ? three : two} table={button ? s.s1 : small(s.s1)} onChange={v => change({ s1: button ? v : spread(v) })} />
      <Lut name="Next S0" inputs={button ? three : two} table={button ? s.s0 : small(s.s0)} onChange={v => change({ s0: button ? v : spread(v) })} />
      {LAMP.map(([id]) => <Lut key={id} name={id[0].toUpperCase() + id.slice(1)} inputs={two} table={s[id]} onChange={v => change({ [id]: v })} />)}
      {remember && <Lut name="Next Saved" inputs={['Button', 'Saved', 'Red']} table={s.memory} onChange={v => change({ memory: v })} />}
    </div>
    <Metrics items={[['Lookup tables', String(remember ? 6 : 5)], ['Flip-flops', String(divide + 2 + Number(remember))], ['Each state lasts', seconds < .01 ? `${(seconds * 1000).toFixed(1)} ms` : `${seconds} s`, seconds >= 3 && seconds <= 5 ? 'good' : undefined]]} />
  </Lab>
}
