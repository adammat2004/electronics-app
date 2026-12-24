import { useState } from 'react'
import { Link } from 'react-router-dom'
import Lesson from '../components/Lesson'
import { Activity, Choice, Prose, TryIt } from '../components/LessonKit'
import LessonCode from '../components/LessonCode'
import type { Question } from '../components/Quiz'
import { gateOut, rowKey, rows, type Gate } from '../sim/logic'

const ID = 'logic-gates'

const QUIZ: Question[] = [
  { text: 'A night light should turn on when it’s dark AND someone moves. Which gate?', opts: ['AND', 'OR', 'XOR'], right: 0, why: 'Both conditions must be true at once. In code: if (dark && moving).' },
  { text: 'What does an OR gate output when both inputs are 1?', opts: ['0', '1'], right: 1, why: 'OR is on when at least one input is on, and that includes both.' },
  { text: 'Which gate is on only when its two inputs are different?', opts: ['NAND', 'XOR', 'NOT'], right: 1, why: 'Exclusive OR: 0 1 and 1 0 give 1, but 0 0 and 1 1 give 0.' },
  { text: 'In Arduino code, what does !pressed mean?', opts: ['pressed is very true', 'NOT pressed: the opposite', 'pressed is an error'], right: 1, why: '! is NOT. It turns true into false and false into true.' },
]

const ROWS: Gate[] = ['AND', 'OR', 'NOT', 'NAND', 'XOR']
const CODE: Record<string, string> = { AND: 'a && b', OR: 'a || b', NOT: '!a', NAND: '!(a && b)', XOR: 'a != b' }
const STORY: Record<string, string> = {
  AND: 'both must be on',
  OR: 'either one (or both)',
  NOT: 'the opposite of A',
  NAND: 'AND, then flipped',
  XOR: 'only if they differ',
}

const MYSTERY: Gate[] = ['XOR', 'NAND', 'OR', 'AND']
const GUESSES = [['AND', 'AND'], ['OR', 'OR'], ['NAND', 'NAND'], ['XOR', 'XOR']] as const

function Inputs({ a, b, onChange }: { a: boolean; b: boolean; onChange: (a: boolean, b: boolean) => void }) {
  return <div className="switch-row">
    <button type="button" aria-label={`Input A: ${+a}`} aria-pressed={a} onClick={() => onChange(!a, b)}><b>{+a}</b>A</button>
    <button type="button" aria-label={`Input B: ${+b}`} aria-pressed={b} onClick={() => onChange(a, !b)}><b>{+b}</b>B</button>
  </div>
}

/** Work out which gate is in the box from its outputs alone. */
function MysteryGates() {
  const [n, setN] = useState(0)
  const [[a, b], setInputs] = useState([false, false])
  const [seen, setSeen] = useState<string[]>([])
  const [guess, setGuess] = useState<Gate | null>(null)
  const done = n === MYSTERY.length
  const gate = MYSTERY[Math.min(n, MYSTERY.length - 1)]
  const right = guess === gate
  const flip = (x: boolean, y: boolean) => {
    setInputs([x, y])
    setSeen([...new Set([...seen, rowKey(x, y)])])
  }
  return <TryIt lesson={ID} first={3} title="Name the mystery gates" goals={[[`Test and name all ${MYSTERY.length} hidden gates.`, done]]}>
    {done ? <p className="verdict good" role="status">All four named, from their truth tables alone. That’s how you’d check an unmarked chip on the bench.</p> : <>
      <p>Box {n + 1} of {MYSTERY.length}. Flip the inputs until the table has all four rows, then name the gate.</p>
      <div className="side-by-side">
        <Inputs a={a} b={b} onChange={flip} />
        <table className="truth-table" style={{ width: '100%' }}>
          <thead><tr><th>A</th><th>B</th><th>Output</th></tr></thead>
          <tbody>{rows('AND').map(([x, y]) => {
            const key = rowKey(x, y)
            return <tr key={key} className={x === a && y === b && seen.includes(key) ? 'current' : undefined}><td>{+x}</td><td>{+y}</td><td>{seen.includes(key) ? +gateOut(gate, x, y) : '?'}</td></tr>
          })}</tbody>
        </table>
      </div>
      {seen.length < 4 ? <p>{seen.length} of 4 rows found.</p> : <>
        <Choice label="Which gate is it?" value={guess as typeof GUESSES[number][0] | null} options={GUESSES} onChange={setGuess} />
        {guess && <p className={`verdict ${right ? 'good' : 'bad'}`} role="status">{right ? `Yes, ${gate}: ${STORY[gate]}.` : `Not ${guess}. That one means “${STORY[guess]}”. Compare it with the table.`}</p>}
        {right && <button type="button" className="btn btn-primary" style={{ alignSelf: 'flex-start' }} onClick={() => { setN(n + 1); setGuess(null); setSeen([]); setInputs([false, false]) }}>{n === MYSTERY.length - 1 ? 'Finish' : 'Next box'}</button>}
      </>}
    </>}
  </TryIt>
}

export default function LogicGates() {
  const [a, setA] = useState(true)
  const [b, setB] = useState(false)
  return <Lesson id={ID} goals={5} quiz={QUIZ} lead="Every decision a computer makes comes down to a few simple rules for combining on and off. You already use them in if statements.">
    <Prose>
      <h2>Gates and truth tables</h2>
      <p>A <strong>logic gate</strong> is a small circuit, made of transistors, with one or two inputs and one output. Each input is a bit, 0 or 1 (in a 5 V circuit, 0 V or 5 V). The gate’s rule decides the output. A list of every input combination and its result is called a <strong>truth table</strong>.</p>
    </Prose>
    <TryIt lesson={ID} title="Every gate at once" goals={[
      ['Switch the AND gate on.', a && b],
      ['Find the inputs that turn both OR and XOR off, but leave NAND on.', !a && !b],
      ['Switch XOR on with A at 0.', !a && b],
    ]}>
      <Inputs a={a} b={b} onChange={(x, y) => { setA(x); setB(y) }} />
      <table className="truth-table" style={{ width: '100%' }}>
        <thead><tr><th>Gate</th><th>Rule</th><th>In code</th><th>Output</th></tr></thead>
        <tbody>
          {ROWS.map((g) => {
            const out = gateOut(g, a, b)
            return (
              <tr key={g} className={out ? 'current' : undefined}>
                <td>{g}</td><td style={{ fontFamily: 'Figtree Variable, sans-serif' }}>{STORY[g]}</td><td>{CODE[g]}</td>
                <td aria-label={out ? '1' : '0'}>{out ? '● 1' : '○ 0'}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </TryIt>
    <Activity title="Name the mystery gates" first={3} goals={1}><MysteryGates /></Activity>
    <Prose>
      <h2>Gates in code</h2>
      <p>Use <code className="code-inline">&amp;&amp;</code>, <code className="code-inline">||</code> and <code className="code-inline">!</code> for true/false conditions. You can chain them: <code className="code-inline">a &amp;&amp; b &amp;&amp; !c</code>.</p>
      <div className="tip">The single-character versions &amp;, | and ^ work on each bit of a number separately, which is handy for patterns of LEDs.</div>
    </Prose>
    <LessonCode lesson={ID} n={4} title="Write the rule for a night light" />
    <Prose>
      <h2>From gates to computers</h2>
      <p>Gates combine into bigger things. An XOR and an AND together make a <strong>half adder</strong>, which adds two bits. Chain adders and you can add any numbers. Add some gates that remember a bit (a <strong>flip-flop</strong>) and you have memory. A processor is billions of these.</p>
      <p>You can buy gates as chips: the 74HC08 has four AND gates, the 74HC32 four OR gates. The 74HC595 shift register is built from flip-flops.</p>
      <p>Build a half adder in the <Link to="/projects/logic-lab">Logic gate lab</Link>.</p>
    </Prose>
  </Lesson>
}
