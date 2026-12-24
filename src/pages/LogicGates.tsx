import { useState } from 'react'
import { Link } from 'react-router-dom'
import LevelEyebrow from '../components/LevelEyebrow'
import LessonEnd from '../components/LessonEnd'
import type { Question } from '../components/Quiz'
import { gateOut, type Gate } from '../sim/logic'

const LESSON_ID = 'logic-gates'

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

export default function LogicGates() {
  const [a, setA] = useState(true)
  const [b, setB] = useState(false)
  return (
    <div className="page narrow">
      <div className="stack" style={{ gap: 10 }}>
        <LevelEyebrow concept={LESSON_ID} />
        <h1>Logic gates</h1>
        <p className="lead">Every decision a computer makes comes down to a few simple rules for combining on and off. You already use them in if statements.</p>
      </div>

      <section className="stack" style={{ fontSize: 17, lineHeight: 1.65 }}>
        <p>A <strong>logic gate</strong> is a small circuit, made of transistors, with one or two inputs and one output. Each input is a bit, 0 or 1 (in a 5 V circuit, 0 V or 5 V). The gate’s rule decides the output. A list of every input combination and its result is called a <strong>truth table</strong>.</p>
      </section>

      <section className="card stack" style={{ gap: 18 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
          <h2 style={{ fontSize: 22 }}>Every gate at once</h2>
          <span className="pill teal">Interactive</span>
        </div>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <button type="button" className={`btn ${a ? 'btn-primary' : 'btn-ghost'}`} aria-pressed={a} onClick={() => setA(!a)}>A = {a ? 1 : 0}</button>
          <button type="button" className={`btn ${b ? 'btn-primary' : 'btn-ghost'}`} aria-pressed={b} onClick={() => setB(!b)}>B = {b ? 1 : 0}</button>
        </div>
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
      </section>

      <section className="stack" style={{ fontSize: 17, lineHeight: 1.65 }}>
        <h2 style={{ fontSize: 24 }}>From gates to computers</h2>
        <p>Gates combine into bigger things. An XOR and an AND together make a <strong>half adder</strong>, which adds two bits. Chain adders and you can add any numbers. Add some gates that remember a bit (a <strong>flip-flop</strong>) and you have memory. A processor is billions of these.</p>
        <p>You can buy gates as chips: the 74HC08 has four AND gates, the 74HC32 four OR gates. The 74HC595 shift register is built from flip-flops.</p>
        <div className="tip">In code, use && and || for true/false conditions. The single-character versions &, | and ^ work on each bit of a number separately, which is handy for patterns of LEDs.</div>
        <p>Try it: build a half adder in the <Link to="/projects/logic-lab">Logic gate lab</Link>.</p>
      </section>

      <LessonEnd lessonId={LESSON_ID} questions={QUIZ} />
    </div>
  )
}
