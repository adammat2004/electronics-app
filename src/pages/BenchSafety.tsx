import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Lesson, Prose, TryIt } from '../components/LessonKit'
import type { Question } from '../components/Quiz'

const ID = 'bench-safety'
const CASES: [text: string, safe: boolean, why: string][] = [
  ['Building an LED circuit on a breadboard from 3 AA cells.', true, 'Low voltage and low energy. Check for shorts and carry on.'],
  ['Opening a phone charger to see why it stopped working.', false, 'Its capacitors can hold a dangerous charge even when unplugged. Recycle it and buy a certified one.'],
  ['Moving a wire on the breadboard while the USB cable is plugged in.', false, 'You won’t get a shock, but a slip can short 5 V to a pin and kill the board. Unplug first.'],
  ['Running a 5 V fan from a USB power supply and a transistor.', true, 'Fine. The supply’s mains side is sealed. Add the flyback diode and check the current rating.'],
  ['Wiring a bare relay module to a mains lamp, following a video.', false, 'Exposed mains can kill you or start a fire. Use a certified smart plug instead.'],
  ['Leaving a lithium cell charging on your bed overnight.', false, 'If a cell fails, bedding feeds the fire. Charge on a hard surface while you’re around.'],
  ['Measuring a 9 V battery with a multimeter set to DC volts.', true, 'Just right. Check that the red lead is in the VΩ socket.'],
]
const QUIZ: Question[] = [
  { text: 'What is the first thing to do before changing a circuit?', opts: ['Disconnect the power', 'Put on gloves', 'Take a photo'], right: 0, why: 'Every time, even at 5 V. It protects you and the parts.' },
  { text: 'Why can equipment be dangerous after it’s unplugged?', opts: ['The cable stays live', 'Large capacitors stay charged'], right: 1, why: 'Power supplies, microwaves and camera flashes can hold a lethal charge for a long time.' },
  { text: 'Someone is being shocked and is still touching the source. What do you do first?', opts: ['Pull them away by the arm', 'Switch the power off, then call for help'], right: 1, why: 'If you touch them, you can be shocked too. Cut the power at the switch or breaker, then call 112 or 999 (or your local emergency number).' },
  { text: 'You walk across a carpet and pick up a bare chip. What’s the risk?', opts: ['A static spark could damage the chip', 'The chip could shock you'], right: 0, why: 'Touch something earthed and metal first, and hold boards by their edges.' },
]

export default function BenchSafety() {
  const [answers, setAnswers] = useState<Record<number, boolean>>({})
  const right = CASES.filter(([, safe], i) => answers[i] === safe).length
  return <Lesson id={ID} goals={1} quiz={QUIZ} lead="Battery and USB projects are very safe. A few things around them are not. Learn to tell the difference before you pick up a tool.">
    <Prose>
      <h2>The line you don’t cross</h2>
      <p>Everything in this app runs from batteries, USB or a sealed low-voltage adapter. <strong>Never work on anything connected to the mains</strong>, or open anything that plugs into it. If a project needs to switch mains, use a certified smart plug, or ask a qualified electrician.</p>
      <h2>What does the harm</h2>
      <ul>
        <li><strong>Shock</strong> comes from current through your body. Voltage pushes it, and wet skin lets more through. Dry skin protects you at battery voltages, but not at 230 V or 120 V.</li>
        <li><strong>Heat</strong> is the usual risk at low voltage. A shorted battery can melt a wire or start a fire at only a few volts.</li>
        <li><strong>Stored energy</strong> stays behind in large capacitors and lithium cells after you switch off.</li>
      </ul>
    </Prose>
    <TryIt lesson={ID} title="Safe, or stop?" goals={[[`Judge all ${CASES.length} situations correctly.`, right === CASES.length]]}>
      <ul className="triage">
        {CASES.map(([text, safe, why], i) => {
          const answer = answers[i]
          return <li key={text} className={answer === undefined ? undefined : answer === safe ? 'right' : 'wrong'}>
            <span>{text}</span>
            <span className="choice-row" role="group" aria-label={text}>
              {[true, false].map(v => <button key={String(v)} type="button" aria-pressed={answer === v} onClick={() => setAnswers({ ...answers, [i]: v })}>{v ? 'Safe' : 'Stop'}</button>)}
            </span>
            {answer !== undefined && <p role="status"><strong>{answer === safe ? 'Yes.' : 'Think again.'}</strong> {why}</p>}
          </li>
        })}
      </ul>
    </TryIt>
    <Prose>
      <h2>Before you power up</h2>
      <ol>
        <li>Clear away drinks, loose wire offcuts and metal jewellery.</li>
        <li>Trace from + to − and check nothing joins them directly.</li>
        <li>Check the polarity of LEDs, chips and any capacitor with a stripe.</li>
        <li>Connect power, then watch and sniff for a few seconds. If something is hot or smells, disconnect it straight away.</li>
      </ol>
      <p>Wear eye protection when you solder or cut leads. For cells and charging, read <Link to="/theory/batteries">Batteries and lithium safety</Link>.</p>
    </Prose>
  </Lesson>
}
