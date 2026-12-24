import { useState } from 'react'
import { Link } from 'react-router-dom'
import Lesson from '../components/Lesson'
import { Metrics, Prose, Slide, TryIt } from '../components/LessonKit'
import type { Question } from '../components/Quiz'

const ID = 'stepper-motors'
const QUIZ: Question[] = [
  { text: 'A motor has 200 steps per turn. How far does one step move it?', opts: ['1.8°', '18°', '200°'], right: 0, why: '360° ÷ 200 = 1.8°.' },
  { text: 'How does your sketch know the position of a stepper?', opts: ['A sensor in the motor', 'It counts the steps it sent', 'It can’t'], right: 1, why: 'There’s no feedback. If something blocks the motor and it misses steps, the count is wrong and nothing notices.' },
  { text: 'A printer needs to know where zero is each time it starts. How?', opts: ['It remembers', 'It drives into an end switch, then counts from there', 'It guesses'], right: 1, why: 'That’s called homing. You hear it whenever a printer or 3D printer wakes up.' },
]
const COILS = ['A', 'B', 'C', 'D']

export default function StepperMotors() {
  const [on, setOn] = useState([false, false, false, false])
  // Total angle in 45° half steps. Coil A is at the top, then clockwise.
  const [angle, setAngle] = useState(0)
  const [turned, setTurned] = useState(0)
  const [steps, setSteps] = useState(100)
  const [stalled, setStalled] = useState(false)
  const flip = (i: number) => {
    const next = on.map((v, k) => k === i ? !v : v)
    setOn(next)
    const x = +next[1] - +next[3], y = +next[0] - +next[2]
    if (!x && !y) return setStalled(next.some(Boolean))
    const want = Math.round(Math.atan2(x, y) * 180 / Math.PI)
    const move = ((want - angle) % 360 + 540) % 360 - 180
    // A pull from directly behind has no reason to go either way.
    if (Math.abs(move) === 180) return setStalled(true)
    setStalled(false)
    setAngle(angle + move)
    setTurned(turned + move)
  }
  return <Lesson id={ID} goals={4} quiz={QUIZ} lead="An ordinary motor spins until you stop it. A stepper turns in small, exact steps, so it can move a 3D printer head by a tenth of a millimetre without any sensor.">
    <Prose>
      <h2>Follow the magnet</h2>
      <p>In the middle is a magnet that can turn. Around it are coils. Switch on a coil and the magnet swings round to face it, then holds still. Switch on the next coil, let go of the last, and it takes another step.</p>
    </Prose>
    <TryIt lesson={ID} title="Be the driver" goals={[
      ['Turn the magnet a full circle clockwise. Switch each new coil on before you switch the old one off.', turned >= 360],
      ['Stop halfway between two coils.', on.filter(Boolean).length === 2 && Math.abs(angle) % 90 === 45],
      ['Now go one full circle backwards from where you got to.', turned < 0],
    ]}>
      <svg className="lab-diagram" viewBox="0 0 480 270" role="img" aria-label={`Stepper motor with coils ${COILS.filter((_, i) => on[i]).join(' and ') || 'all off'}. The magnet points to ${((angle % 360) + 360) % 360} degrees.`}>
        <circle cx="240" cy="135" r="124" fill="#d9dde6" stroke="#9aa1b2" strokeWidth="3" />
        {COILS.map((c, i) => <g key={c} transform={`rotate(${i * 90} 240 135)`}><rect x="216" y="18" width="48" height="42" rx="6" fill={on[i] ? '#f08a24' : '#b9907a'} stroke={on[i] ? '#b45309' : '#8c6a57'} strokeWidth="3" />
          <text x="240" y="45" textAnchor="middle" transform={`rotate(${-i * 90} 240 39)`} style={{ fill: 'white', fontSize: 20 }}>{c}</text></g>)}
        <g style={{ transform: `rotate(${angle}deg)`, transformOrigin: '240px 135px', transition: 'transform .3s' }}>
          <path d="M222 135V84Q240 66 258 84V135Z" fill="#d9463d" /><path d="M222 135V186Q240 204 258 186V135Z" fill="#3b82d6" />
          <text x="240" y="110" textAnchor="middle" style={{ fill: 'white' }}>N</text><text x="240" y="172" textAnchor="middle" style={{ fill: 'white' }}>S</text>
        </g>
        <circle cx="240" cy="135" r="9" fill="#23263d" />
      </svg>
      <div className="switch-row">{COILS.map((c, i) => <button key={c} type="button" aria-pressed={on[i]} aria-label={`Coil ${c}`} onClick={() => flip(i)}><b>{c}</b>{on[i] ? 'On' : 'Off'}</button>)}
        <button type="button" aria-label="Reset count" onClick={() => { setOn([false, false, false, false]); setTurned(0); setStalled(false) }}><b>0</b>Reset count</button></div>
      <Metrics items={[['Position', `${((angle % 360) + 360) % 360}°`], ['Turned so far', `${turned}°`.replace('-', '−'), turned >= 360 ? 'good' : undefined], ['Coils on', `${on.filter(Boolean).length}`]]} />
      <p className="lab-note">{stalled ? 'The pulls are balanced or straight behind the magnet, so it doesn’t move. A real motor buzzes and shakes when the order is wrong.' : 'Two neighbours on together pull it halfway between them. That’s a half step, and it makes the movement smoother.'}</p>
    </TryIt>
    <Prose>
      <h2>Counting steps</h2>
      <p>Real motors have many small teeth, so each step is tiny. The 28BYJ-48 in most starter kits also has a gearbox, which gives it 2048 steps for one turn of its shaft.</p>
      <div className="formula">steps = turns × steps per turn</div>
    </Prose>
    <TryIt lesson={ID} title="Aim it" first={3} goals={[['How many steps turn a 2048-step motor by exactly 90°?', steps === 512]]}>
      <div className="lab-controls"><Slide label="motor.step()" value={steps} min={0} max={2048} step={4} unit="steps" onChange={setSteps} /></div>
      <Metrics items={[['Angle', `${(steps / 2048 * 360).toFixed(1)}°`, steps === 512 ? 'good' : undefined], ['Part of a turn', `${(steps / 2048 * 100).toFixed(1)}%`], ['Time at 12 turns a minute', `${(steps / 2048 * 5).toFixed(2)} s`]]} />
    </TryIt>
    <Prose>
      <h2>Wiring one up</h2>
      <ul>
        <li>The coils need far more current than a pin can give. The 28BYJ-48 comes with a <strong>ULN2003</strong> driver board. Bigger motors use an A4988 or similar.</li>
        <li>Power the driver from its own 5 V supply and join the grounds.</li>
        <li>A stepper uses current even when it’s standing still, because the coil has to hold it. Expect it to get warm.</li>
        <li>Turn it too fast and the magnet can’t keep up. It misses steps without telling you.</li>
      </ul>
      <p>Now use one in the <Link to="/projects/turntable">photo turntable</Link>.</p>
    </Prose>
  </Lesson>
}
