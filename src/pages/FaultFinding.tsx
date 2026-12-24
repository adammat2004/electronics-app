import { useState } from 'react'
import { Link } from 'react-router-dom'
import Lesson from '../components/Lesson'
import { Prose, TryIt } from '../components/LessonKit'
import type { Question } from '../components/Quiz'

const ID = 'fault-finding'
const STAGES = 8
const QUIZ: Question[] = [
  { text: 'A project has stopped working. What do you check first?', opts: ['Rewrite the code', 'Power: is the right voltage reaching the board?', 'Replace the main chip'], right: 1, why: 'It’s quick to check, it’s the most common cause, and nothing else can work without it.' },
  { text: 'Sixteen stages, one break. How many tests does halving need?', opts: ['4', '8', '15'], right: 0, why: '16, 8, 4, 2, 1: each test halves what’s left.' },
  { text: 'You changed three things and now it works. What’s the problem with that?', opts: ['Nothing', 'You don’t know which one fixed it, or if it will come back'], right: 1, why: 'Change one thing at a time and test after each.' },
  { text: 'An LED blinks when driven by a two-line test sketch, but not in your project. Where is the fault likely to be?', opts: ['The LED wiring', 'Your project’s code or pin number'], right: 1, why: 'The test proved the wiring works, which leaves the code.' },
]

const randomBreak = (not?: number): number => {
  const n = 1 + Math.floor(Math.random() * STAGES)
  return n === not ? randomBreak(not) : n
}

export default function FaultFinding() {
  // The signal is lost inside stage `broken`: test points before it read OK, later ones read nothing.
  const [broken, setBroken] = useState(5)
  const [tested, setTested] = useState<number[]>([])
  const [guess, setGuess] = useState<number | null>(null)
  const [wrong, setWrong] = useState(0)
  const found = guess === broken
  const lastGood = Math.max(0, ...tested.filter(t => t < broken))
  const firstBad = Math.min(STAGES, ...tested.filter(t => t >= broken))
  const restart = () => { setBroken(randomBreak(broken)); setTested([]); setGuess(null); setWrong(0) }
  return <Lesson id={ID} goals={2} quiz={QUIZ} lead="Good fault-finders aren’t lucky. They ask questions that rule out half the circuit at a time.">
    <Prose>
      <h2>A method that works</h2>
      <ol>
        <li><strong>Look.</strong> Loose wires, wrong holes, a part in backwards, anything hot or burnt.</li>
        <li><strong>Check power.</strong> Measure the supply at the part that isn’t working, not at the battery.</li>
        <li><strong>Say what should happen.</strong> You can’t spot a wrong reading until you know the right one.</li>
        <li><strong>Halve it.</strong> Test in the middle. If it’s good there, the fault is later. If not, it’s earlier.</li>
        <li><strong>Change one thing</strong>, then test again.</li>
      </ol>
    </Prose>
    <TryIt lesson={ID} title="Halve the search" goals={[
      ['Find the broken stage.', found],
      ['Find a broken stage with 3 tests or fewer and no wrong guesses.', found && tested.length <= 3 && wrong === 0 && lastGood === broken - 1 && firstBad === broken],
    ]}>
      <p>A 5 V signal passes through eight stages and never comes out. Test between stages to see if the signal is still there, then choose the stage that loses it.</p>
      <div className="stack">
        <strong>Test after stage</strong>
        <div className="choice-row">{Array.from({ length: STAGES }, (_, i) => i + 1).map(n => <button key={n} type="button" disabled={found} aria-pressed={tested.includes(n)} aria-label={`Test after stage ${n}`}
          onClick={() => tested.includes(n) || setTested([...tested, n])}>{n}{tested.includes(n) && <> · {n < broken ? '5 V' : '0 V'}</>}</button>)}</div>
        <strong>The broken stage is</strong>
        <div className="choice-row">{Array.from({ length: STAGES }, (_, i) => i + 1).map(n => <button key={n} type="button" disabled={found} aria-pressed={guess === n} aria-label={`Stage ${n} is broken`} onClick={() => { setGuess(n); if (n !== broken) setWrong(wrong + 1) }}>{n}</button>)}</div>
      </div>
      <p className={`verdict ${found ? 'good' : guess ? 'bad' : ''}`} role="status">{found ? `Stage ${broken} it is, with ${tested.length} ${tested.length === 1 ? 'test' : 'tests'}. ${tested.length <= 3 ? 'Halving eight stages never takes more than three.' : 'Try again and start in the middle.'}`
        : guess ? `Stage ${guess} isn’t the one. A broken stage has 5 V going in and 0 V coming out.`
          : tested.length ? `The fault is ${lastGood + 1 === firstBad ? `in stage ${firstBad}` : `somewhere in stages ${lastGood + 1} to ${firstBad}`}.` : 'The fault could be in any of the 8 stages.'}</p>
      <div className="lab-controls"><button type="button" className="btn btn-ghost" onClick={restart}>New fault</button></div>
    </TryIt>
    <Prose>
      <h2>Hardware or code?</h2>
      <p>With an Arduino or Pi, split those two first. Upload a sketch that only blinks the output you’re testing. If it works, the wiring is fine and the fault is in your code. In code, <code className="code-inline">Serial.println()</code> is your meter: print a value halfway through and see if it’s what you expected.</p>
      <p>Now try it on four broken circuits at the <Link to="/projects/fault-finder">Fault-finding bench</Link>.</p>
    </Prose>
  </Lesson>
}
