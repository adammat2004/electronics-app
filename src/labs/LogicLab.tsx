import Lab, { type Experiment } from './Lab'
import { useExperiment } from './useExperiment'
import { GATES, gateOut, halfAdder, nibble, rowKey, rows, type Gate } from '../sim/logic'

interface LogicSettings {
  bits: number
  gate: Gate
  a: boolean
  b: boolean
  /** Truth-table rows tried for each gate, like '01'. */
  tried: Partial<Record<Gate, string[]>>
}

const INITIAL: LogicSettings = { bits: 0, gate: 'AND', a: false, b: false, tried: {} }

const GATE_PATH: Record<Exclude<Gate, 'ADDER'>, string> = {
  AND: 'M0 0H50A50 50 0 0 1 50 100H0Z',
  NAND: 'M0 0H50A50 50 0 0 1 50 100H0Z',
  OR: 'M0 0Q50 0 100 50Q50 100 0 100Q25 50 0 0Z',
  XOR: 'M0 0Q50 0 100 50Q50 100 0 100Q25 50 0 0Z',
  NOT: 'M0 10L80 50L0 90Z',
}
const BUBBLE: Partial<Record<Gate, number>> = { NOT: 87, NAND: 107 }

const ON = '#0b37c4'
const OFF = '#343d61'

function Switch({ x, y, on, label, onToggle }: { x: number; y: number; on: boolean; label: string; onToggle: () => void }) {
  return (
    <g transform={`translate(${x} ${y})`} onClick={onToggle} style={{ cursor: 'pointer' }} role="button" aria-label={`Switch ${label}: ${on ? '1, on' : '0, off'}. Click to flip.`} tabIndex={0}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onToggle() } }}>
      <rect x="-30" y="-20" width="60" height="40" rx="20" fill={on ? ON : '#d6d9e4'} />
      <circle cx={on ? 10 : -10} cy="0" r="15" fill="white" stroke="#0002" />
      <text x="-48" y="5" textAnchor="end">{label}</text>
      <text x="0" y="40" textAnchor="middle" style={{ fontFamily: 'var(--mono)' }}>{on ? '1' : '0'}</text>
    </g>
  )
}

function Lamp({ x, y, on, label }: { x: number; y: number; on: boolean; label: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {on && <circle r="34" fill="#ffb02e" opacity=".3" />}
      <circle r="18" fill={on ? '#ffb02e' : '#5d4637'} stroke={on ? '#f08a24' : '#3b2c22'} strokeWidth="3" />
      <ellipse cx="-6" cy="-7" rx="5" ry="3" fill="white" opacity={on ? 0.7 : 0.25} />
      <text x="0" y="44" textAnchor="middle">{label} = {on ? 1 : 0}</text>
    </g>
  )
}

function GateDiagram({ s, flip }: { s: LogicSettings; flip: (k: 'a' | 'b') => void }) {
  const { gate, a, b } = s
  const single = gate === 'NOT'
  if (gate === 'ADDER') {
    const { sum, carry } = halfAdder(a, b)
    return (
      <svg className="lab-diagram" viewBox="0 0 560 300" role="img" aria-label={`Half adder. A is ${+a}, B is ${+b}. Sum is ${+sum}, carry is ${+carry}: ${+carry}${+sum} in binary, which is ${+a + +b}.`}>
        <g fill="none" strokeWidth="4" strokeLinecap="round">
          <path d="M130 90H200V95H240M200 90V200H240" stroke={a ? ON : OFF} />
          <path d="M130 210H170V125H240M170 210V230H240" stroke={b ? ON : OFF} />
          <path d="M340 110H440" stroke={sum ? ON : OFF} />
          <path d="M335 215H440" stroke={carry ? ON : OFF} />
        </g>
        <g transform="translate(240 60)"><path d="M-12 0Q13 50 -12 100" fill="none" stroke={OFF} strokeWidth="3" /><path d={GATE_PATH.XOR} fill="white" stroke={OFF} strokeWidth="3" /><text x="38" y="56" textAnchor="middle">XOR</text></g>
        <g transform="translate(240 165)"><path d={GATE_PATH.AND} fill="white" stroke={OFF} strokeWidth="3" /><text x="42" y="56" textAnchor="middle">AND</text></g>
        <Switch x={90} y={90} on={a} label="A" onToggle={() => flip('a')} />
        <Switch x={90} y={210} on={b} label="B" onToggle={() => flip('b')} />
        <Lamp x={470} y={110} on={sum} label="Sum" />
        <Lamp x={470} y={215} on={carry} label="Carry" />
        <text x="280" y="290" textAnchor="middle">{+a} + {+b} = {+carry}{+sum} in binary = {+a + +b}</text>
      </svg>
    )
  }
  const out = gateOut(gate, a, b)
  const bubble = BUBBLE[gate]
  const outX = bubble ? bubble + 7 : gate === 'AND' ? 100 : 100
  return (
    <svg className="lab-diagram" viewBox="0 0 560 260" role="img" aria-label={`${gate} gate. ${single ? `Input A is ${+a}` : `A is ${+a}, B is ${+b}`}. Output is ${+out}.`}>
      <g fill="none" strokeWidth="4" strokeLinecap="round">
        <path d={single ? 'M130 130H220' : 'M130 80H160V105H225'} stroke={a ? ON : OFF} />
        {!single && <path d="M130 180H160V155H225" stroke={b ? ON : OFF} />}
        <path d={`M${220 + outX} 130H440`} stroke={out ? ON : OFF} />
      </g>
      <g transform="translate(220 80)">
        {gate === 'XOR' && <path d="M-12 0Q13 50 -12 100" fill="none" stroke={OFF} strokeWidth="3" />}
        <path d={GATE_PATH[gate]} fill="white" stroke={OFF} strokeWidth="3" />
        {bubble && <circle cx={bubble} cy="50" r="7" fill="white" stroke={OFF} strokeWidth="3" />}
        <text x={single ? 28 : 42} y="56" textAnchor="middle">{gate}</text>
      </g>
      <Switch x={90} y={single ? 130 : 80} on={a} label="A" onToggle={() => flip('a')} />
      {!single && <Switch x={90} y={180} on={b} label="B" onToggle={() => flip('b')} />}
      <Lamp x={470} y={130} on={out} label="Out" />
    </svg>
  )
}

function TruthTable({ s }: { s: LogicSettings }) {
  const { gate, a, b, tried } = s
  const seen = tried[gate] ?? []
  const adder = gate === 'ADDER'
  const single = gate === 'NOT'
  return (
    <table className="truth-table">
      <caption>{adder ? 'Half adder' : gate} truth table · rows you have tried are ticked</caption>
      <thead><tr><th>A</th>{!single && <th>B</th>}{adder ? <><th>Carry</th><th>Sum</th></> : <th>Out</th>}<th aria-label="Tried" /></tr></thead>
      <tbody>
        {rows(gate).map(([x, y]) => {
          const key = rowKey(x, y)
          const done = seen.includes(key)
          const current = x === a && (single || y === b)
          const { sum, carry } = halfAdder(x, y)
          return (
            <tr key={key} className={current ? 'current' : undefined}>
              <td>{+x}</td>{!single && <td>{+y}</td>}
              {adder ? <><td>{done ? +carry : '?'}</td><td>{done ? +sum : '?'}</td></> : <td>{done ? +gateOut(gate, x, y) : '?'}</td>}
              <td>{done ? '✓' : ''}</td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

export default function LogicLab() {
  const [s, change, reset] = useExperiment('logic-lab', INITIAL)
  const { bits, gate, a, b, tried } = s
  const triedRows = (g: Gate) => tried[g] ?? []
  const remember = (next: Partial<LogicSettings>) => {
    const m = { ...s, ...next }
    const key = rowKey(m.a, m.gate === 'NOT' ? false : m.b)
    const list = m.tried[m.gate] ?? []
    change({ ...next, tried: list.includes(key) ? m.tried : { ...m.tried, [m.gate]: [...list, key] } })
  }
  const flip = (k: 'a' | 'b') => remember({ [k]: !s[k] })
  const all = (g: Gate) => rows(g).every(([x, y]) => triedRows(g).includes(rowKey(x, y)))

  const steps: Experiment[] = [
    {
      title: 'Count with switches',
      body: 'A computer stores everything as bits: switches that are off (0) or on (1). Four bits in a row can count from 0 to 15. Each place is worth double the one to its right: 8, 4, 2, 1. Add up the places that are on.',
      task: 'Use the four bit switches to make the number 11.',
      hint: '11 = 8 + 2 + 1. Switch on the 8, the 2 and the 1, and leave the 4 off.',
      error: bits === 11 ? null : `That shows ${bits}. Make it 11.`,
      success: '1011 in binary is 11. An Arduino byte has 8 of these switches, so it can hold 0 to 255: that is why analogWrite stops at 255.',
    },
    {
      title: 'The AND gate',
      body: 'A logic gate is a tiny circuit that looks at its inputs and switches its output on or off. An AND gate only turns on when input A and input B are both 1, like a car that needs both the key turned and the brake pressed.',
      task: 'Choose AND, then find the one input combination that lights the output.',
      hint: 'Click the switches on the left of the diagram to flip A and B.',
      error: gate !== 'AND' ? 'Choose the AND gate first.' : !(a && b) ? 'The output is still off. Keep trying combinations.' : null,
      success: 'Only 1 AND 1 gives 1. In code you write it as && : if (pressed && dark) only runs when both are true.',
    },
    {
      title: 'Fill in a truth table',
      body: 'A truth table lists every combination of inputs and what comes out. With two inputs there are four rows. An OR gate turns on when A or B (or both) are 1.',
      task: 'Choose OR and try all four combinations of A and B to complete its truth table.',
      hint: 'Go 00, 01, 10, 11. The table ticks each row you try.',
      error: gate !== 'OR' ? 'Choose the OR gate.' : !all('OR') ? `You have tried ${triedRows('OR').length} of 4 rows. Try the rest.` : null,
      success: 'OR is only 0 when both inputs are 0. In code it’s ||. Try NOT and NAND too: NAND is AND with its answer flipped, and any circuit can be built from NAND gates alone.',
    },
    {
      title: 'One or the other: XOR',
      body: 'XOR means “exclusive OR”: on when the inputs are different, off when they are the same. It is how a light on a staircase works, with a switch at the top and the bottom: flipping either one changes the light.',
      task: 'Choose XOR and try all four rows. Spot the difference from OR.',
      hint: 'Compare the 1, 1 row with the OR gate’s.',
      error: gate !== 'XOR' ? 'Choose the XOR gate.' : !all('XOR') ? `You have tried ${triedRows('XOR').length} of 4 rows.` : null,
      success: 'XOR differs from OR only in the last row: 1 XOR 1 is 0. That makes it perfect for adding, as you’ll see next.',
    },
    {
      title: 'Build a calculator',
      body: 'Adding two bits: 0 + 0 = 0, 0 + 1 = 1, but 1 + 1 = 2, which is 10 in binary, so you write 0 and carry 1. The sum digit is A XOR B and the carry is A AND B. Two gates make a half adder, the building block inside every processor.',
      task: 'Choose Half adder and work out 1 + 1.',
      hint: 'Turn both A and B on, then read Carry and Sum together as a binary number.',
      error: gate !== 'ADDER' ? 'Choose Half adder.' : !(a && b) ? 'Set both inputs to 1 to add 1 + 1.' : null,
      success: 'Carry 1, sum 0: 10 in binary is 2. Chain adders together, passing each carry along, and you can add numbers of any size.',
    },
  ]

  return (
    <Lab id="logic-lab" steps={steps} reset={reset} hardware={<>
      <p>Real logic gates come in chips. A 74HC08 has four AND gates; a 74HC32 has four OR gates and a 74HC86 has four XOR gates. They all share the same 14-pin layout.</p>
      <ol>
        <li>Push the chip across the middle gap, notch on the left. Pin 14 (top left) goes to 5V and pin 7 (bottom right) to GND.</li>
        <li>Gate 1 uses pins 1 and 2 as inputs and pin 3 as its output. Give each input a push button to 5V and a 10 kΩ pull-down resistor to GND, so it reads 0 until pressed.</li>
        <li>Wire pin 3 through a 220 Ω resistor to an LED, short leg to GND. Press the buttons to check the truth table. Never leave unused inputs floating: tie them to GND.</li>
      </ol>
    </>}>
      <div className="binary-panel" role="group" aria-label="Four-bit binary number">
        {nibble(bits).map(({ v, on }) => (
          <button key={v} type="button" aria-pressed={on} onClick={() => change({ bits: bits ^ v })} aria-label={`Bit worth ${v}: ${on ? 'on' : 'off'}`}>
            <span className="bit">{on ? 1 : 0}</span><span className="place">{v}</span>
          </button>
        ))}
        <output aria-live="polite"><span>=</span>{bits}</output>
      </div>
      <div className="lab-controls">
        <label>Gate<select value={gate} onChange={(e) => remember({ gate: e.target.value as Gate })}>
          {GATES.map((g) => <option key={g} value={g}>{g === 'ADDER' ? 'Half adder' : g}</option>)}
        </select></label>
      </div>
      <GateDiagram s={s} flip={flip} />
      <TruthTable s={s} />
      <p className="lab-note">In code, AND is &&, OR is ||, NOT is ! and XOR on bits is ^. <a href="#/theory/logic-gates">Read the logic gates lesson</a></p>
    </Lab>
  )
}
