import { useState } from 'react'
import { Link } from 'react-router-dom'
import Lesson from '../components/Lesson'
import { Metrics, Prose, TryIt } from '../components/LessonKit'
import { WIRE } from '../components/Symbols'
import type { Question } from '../components/Quiz'

const ID = 'h-bridges'
const QUIZ: Question[] = [
  { text: 'How do you reverse a DC motor?', opts: ['Lower the voltage', 'Swap the direction of the current', 'Use a longer wire'], right: 1, why: 'Current the other way reverses the magnetic pull. An H-bridge swaps it without touching the wires.' },
  { text: 'What is shoot-through?', opts: ['Both switches on one side closed, shorting the supply', 'A motor running too fast', 'A loose wire'], right: 0, why: 'The current skips the motor and goes straight from + to −. Driver chips leave a tiny gap between switching to prevent it.' },
  { text: 'Why choose a TB6612 instead of the older L298N for a small battery robot?', opts: ['It’s louder', 'It wastes much less voltage', 'It needs no wires'], right: 1, why: 'The L298N’s older transistors lose about 2 V. On a 6 V battery that’s a third of your power, turned into heat.' },
]

export default function HBridges() {
  // Top left, top right, bottom left, bottom right.
  const [s, setS] = useState([false, false, false, false])
  const [tl, tr, bl, br] = s
  const short = (tl && bl) || (tr && br)
  const forward = !short && tl && br, reverse = !short && tr && bl
  const brake = !short && ((tl && tr) || (bl && br))
  const state = short ? 'Short circuit' : forward ? 'Forwards' : reverse ? 'Backwards' : brake ? 'Braking' : 'Coasting'
  const live = (on: boolean) => on ? short ? '#e5484d' : '#f08a24' : WIRE
  const sw = (x: number, y: number, i: number) => <g transform={`translate(${x} ${y})`}>
    <path d={s[i] ? 'M0 -16V16' : 'M0 16L18 -13'} stroke={live(s[i])} strokeWidth="5" strokeLinecap="round" /><circle cy="-18" r="5" fill="white" stroke={WIRE} strokeWidth="3" /><circle cy="18" r="5" fill="white" stroke={WIRE} strokeWidth="3" />
    <text x={x < 240 ? -18 : 28} y="6" textAnchor={x < 240 ? 'end' : 'start'}>S{i + 1}</text>
  </g>
  return <Lesson id={ID} goals={4} quiz={QUIZ} lead="One transistor can switch a motor on and off. To make it go backwards as well, you need four switches in the shape of an H.">
    <Prose>
      <h2>Four switches, one motor</h2>
      <p>The motor is the crossbar of the H. Close two switches that are diagonally opposite and current flows through the motor one way. Close the other diagonal pair and it flows the other way.</p>
    </Prose>
    <TryIt lesson={ID} title="Drive the motor" goals={[
      ['Send the current from left to right: forwards.', forward],
      ['Reverse it.', reverse],
      ['Brake: join both ends of the motor together, without using the diagonal pairs.', brake],
      ['Close S1 and S3 together to see what must never happen.', short],
    ]}>
      <svg className="lab-diagram" viewBox="0 0 480 270" role="img" aria-label={`H-bridge. Closed switches: ${s.map((v, i) => v ? `S${i + 1}` : '').filter(Boolean).join(', ') || 'none'}. ${state}.`}>
        <g fill="none" strokeWidth="4"><path d="M60 24H360M120 24V52M360 24V52" stroke={WIRE} /><path d="M120 88V182M360 88V182M120 135H200M280 135H360" stroke={forward || reverse ? '#f08a24' : WIRE} /><path d="M120 218V246H360V218M60 246H120" stroke={WIRE} /></g>
        {short && <path d={tl && bl ? 'M120 24V246' : 'M360 24V246'} stroke="#e5484d" strokeWidth="9" opacity=".5" />}
        {sw(120, 70, 0)}{sw(360, 70, 1)}{sw(120, 200, 2)}{sw(360, 200, 3)}
        <circle cx="240" cy="135" r="40" fill={short ? '#fbdcd5' : '#fff'} stroke={WIRE} strokeWidth="4" />
        {(forward || reverse) ? <path className="spin" style={{ animationDirection: reverse ? 'reverse' : undefined, transformOrigin: '240px 135px' }} d="M240 109A26 26 0 1 1 214 135M233 101L243 109L233 118" fill="none" stroke="#0b37c4" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /> : <text x="240" y="142" textAnchor="middle" style={{ fontSize: 22 }}>M</text>}
        <text x="52" y="30" textAnchor="end">+</text><text x="52" y="252" textAnchor="end">−</text>
      </svg>
      <div className="switch-row">{['Top left', 'Top right', 'Bottom left', 'Bottom right'].map((n, i) => <button key={n} type="button" aria-pressed={s[i]} aria-label={`S${i + 1}, ${n.toLowerCase()}`} onClick={() => setS(s.map((v, k) => k === i ? !v : v))}><b>S{i + 1}</b>{s[i] ? 'Closed' : 'Open'}</button>)}</div>
      <Metrics items={[['Motor', state, short ? 'bad' : forward || reverse ? 'good' : undefined], ['Current', short ? 'Far too much' : forward || reverse ? 'Through the motor' : 'None', short ? 'bad' : undefined], ['Closed', `${s.filter(Boolean).length} of 4`]]} />
      <p className="lab-note">{short ? 'The current goes straight from + to −. For real, this kills the switches or the battery in a moment. Open one of the pair.' : brake ? 'A spinning motor is also a generator. With its ends joined, it works against itself and stops quickly.' : state === 'Coasting' ? 'With no complete path, the motor just rolls to a stop.' : 'PWM on one of these switches would set the speed.'}</p>
    </TryIt>
    <Prose>
      <h2>Use a driver chip</h2>
      <p>You never build this from loose parts. A driver such as the <strong>TB6612</strong> has two H-bridges, protection against shoot-through and flyback diodes, all worked by logic pins. For each motor:</p>
      <div className="table-scroll"><table>
        <thead><tr><th>IN1</th><th>IN2</th><th>PWM</th><th>Motor</th></tr></thead>
        <tbody>
          <tr><td>HIGH</td><td>LOW</td><td>Speed</td><td>Forwards</td></tr>
          <tr><td>LOW</td><td>HIGH</td><td>Speed</td><td>Backwards</td></tr>
          <tr><td>HIGH</td><td>HIGH</td><td>Any</td><td>Brake</td></tr>
          <tr><td>LOW</td><td>LOW</td><td>HIGH</td><td>Coast</td></tr>
        </tbody>
      </table></div>
      <ul>
        <li>Give the motors their own battery on VM. Join its − to the Arduino’s GND.</li>
        <li>STBY must be HIGH, or nothing moves. It’s the most common mistake.</li>
        <li>Check the motor’s <strong>stall current</strong>, which is what it draws when it’s blocked. The driver has to survive that too.</li>
      </ul>
      <p>Two H-bridges and two motors make a robot. Build one in <Link to="/projects/rover">the rover</Link> project.</p>
    </Prose>
  </Lesson>
}
