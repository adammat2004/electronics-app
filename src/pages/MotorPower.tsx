import { useState } from 'react'
import { Link } from 'react-router-dom'
import Lesson from '../components/Lesson'
import { Activity, Choice, Metrics, Pick, Prose, TryIt } from '../components/LessonKit'
import type { Question } from '../components/Quiz'

const ID = 'motor-power'

const QUIZ: Question[] = [
  { text: 'What does the diode across a motor do?', opts: ['Gives the switch-off spike a safe path', 'Makes the motor faster', 'Stops the motor running backwards'], right: 0, why: 'When the current stops suddenly, the motor’s coil pushes back with a big voltage spike. The diode lets that current loop harmlessly through the motor.' },
  { text: 'Which way round does the flyback diode go?', opts: ['Stripe (cathode) towards +5V', 'Stripe towards the transistor'], right: 0, why: 'In normal running it’s reverse-biased and does nothing. It only conducts the spike, which comes out of the transistor end.' },
  { text: 'You power a motor from a separate battery pack. What else must you connect?', opts: ['The battery’s − to the Arduino’s GND', 'The battery’s + to 5V', 'Nothing'], right: 0, why: 'Both circuits need a shared ground so the transistor’s base signal has a reference to push against.' },
  { text: 'Your Arduino resets every time the servo moves. Most likely cause?', opts: ['The servo pulls the 5V supply down', 'Wrong servo angle', 'Serial is too fast'], right: 0, why: 'A starting motor can draw a big burst of current, the voltage dips, and the Arduino browns out. Use a separate motor supply and join the grounds.' },
]

/** Voltage at the transistor's collector over time, around the moment the motor is switched off. */
function spikePath(diode: boolean, w: number, h: number, vmax: number) {
  const pts: string[] = []
  for (let i = 0; i <= 200; i++) {
    const t = i / 200 // 0..1, switch-off at t = 0.4
    let v: number
    if (t < 0.4) v = 0.2 // transistor on: collector near 0 V
    else {
      const dt = (t - 0.4) * 60
      v = diode ? 5 + 0.7 * Math.exp(-dt * 0.8) * (dt < 0.2 ? dt * 5 : 1) : 5 + 55 * Math.exp(-dt * 1.4) * Math.min(1, dt * 8)
      if (diode && dt > 3) v = 5
    }
    const x = (t * w).toFixed(1)
    const y = (h - (Math.min(v, vmax) / vmax) * h).toFixed(1)
    pts.push(`${i === 0 ? 'M' : 'L'}${x} ${y}`)
  }
  return pts.join(' ')
}

/** Choose where a servo gets its power, then make it move. */
function ServoPower() {
  const [supply, setSupply] = useState<'uno' | 'own'>('uno')
  const [ground, setGround] = useState(false)
  const [moved, setMoved] = useState(false)
  const change = (fn: () => void) => { fn(); setMoved(false) }
  const restarts = supply === 'uno'
  const works = !restarts && ground
  return <TryIt lesson={ID} first={2} title="Power a servo" goals={[
    ['Run the servo from the Arduino’s 5V pin and see what a hard start does.', moved && restarts],
    ['Rewire it so the servo moves and the Arduino keeps running.', moved && works],
  ]}>
    <p>The servo’s signal wire is on pin 9. It pulls about 700 mA for a moment whenever it starts to move.</p>
    <div className="lab-controls">
      <Pick label="Servo + wire goes to" value={supply} options={[['uno', 'Arduino 5V pin'], ['own', 'Separate 5 V, 2 A supply']] as const} onChange={v => change(() => setSupply(v))} />
      <label className="inline"><input type="checkbox" checked={supply === 'uno' || ground} disabled={supply === 'uno'} onChange={e => change(() => setGround(e.target.checked))} />Join the supply’s − to Arduino GND</label>
      <button type="button" className="btn btn-primary" onClick={() => setMoved(true)}>Move the servo</button>
    </div>
    <Metrics items={[
      ['Servo', !moved ? 'Waiting' : works ? 'Moves' : restarts ? 'Twitches' : 'Ignores it', !moved ? undefined : works ? 'good' : 'bad'],
      ['Arduino 5 V', moved && restarts ? 'Dips' : 'Steady', moved && restarts ? 'bad' : undefined],
      ['Sketch', moved && restarts ? 'Restarts' : 'Running', moved && restarts ? 'bad' : undefined],
    ]} />
    {moved && <p className={`verdict ${works ? 'good' : 'bad'}`} role="status">{works ? 'The servo’s supply takes the burst, and the shared ground lets the signal make sense at both ends.'
      : restarts ? 'The burst drags the Arduino’s own 5 V down until the chip resets. Your sketch starts again from setup().'
      : 'The servo has plenty of power, but no shared ground. A signal is a voltage compared with ground, so without one it means nothing.'}</p>}
  </TryIt>
}

export default function MotorPower() {
  const [diode, setDiode] = useState(false)
  const [switched, setSwitched] = useState(false)
  const W = 520
  const H = 200
  const vmax = 65
  return <Lesson id={ID} goals={4} quiz={QUIZ} lead="Motors are hungry and they kick. Explore the switch, the flyback diode and the power supply in a small brushed DC motor circuit.">
    <Prose>
      <h2>Three rules</h2>
      <ol>
        <li><strong>Never from a pin.</strong> A small motor can draw hundreds of milliamps and even more during startup. Use a motor driver rated for the motor’s voltage and stall current.</li>
        <li><strong>A diode across it.</strong> A motor is a coil of wire. Cut its current and the coil fights back with a voltage spike that can kill the transistor. A diode gives that spike somewhere safe to go.</li>
        <li><strong>Enough power, one ground.</strong> Use a separate regulated motor supply. Join its negative terminal to Arduino GND. Keep the two positive rails separate.</li>
      </ol>
    </Prose>
    <TryIt lesson={ID} title="See the spike" goals={[
      ['Switch the motor off with no diode, and read the peak.', switched && !diode],
      ['Fit the diode and switch it off again.', switched && diode],
    ]}>
      <p>This illustrative model shows the voltage at the transistor’s collector. Only ever leave the diode out in a simulation. Actual spike heights vary with the motor and wiring.</p>
      <Choice label="Flyback diode" value={diode} options={[[false, 'No diode'], [true, 'With diode']] as const} onChange={v => { setDiode(v); setSwitched(false) }} />
      <svg viewBox={`-44 -14 ${W + 60} ${H + 44}`} role="img" aria-label={switched ? (diode ? 'With the diode, the collector voltage rises to about 5.7 volts and settles at 5 volts.' : 'Without a diode, the collector voltage spikes to about 60 volts.') : 'The motor is running and the collector sits near 0 volts.'} style={{ width: '100%', height: 'auto', background: 'var(--bg)', borderRadius: 5 }}>
        <g fontFamily="Figtree Variable, Arial, sans-serif" fontSize="11" fill="#4A5361">
          {[0, 5, 20, 40, 60].map((v) => {
            const y = H - (v / vmax) * H
            return (
              <g key={v}>
                <line x1="0" x2={W} y1={y} y2={y} stroke={v === 40 ? '#F2B8B5' : '#E3E6EB'} strokeDasharray={v === 40 ? '5 4' : undefined} />
                <text x="-8" y={y + 4} textAnchor="end">{v} V</text>
              </g>
            )
          })}
          <text x={W - 4} y={H - (40 / vmax) * H - 6} textAnchor="end" fill="#B42318">Example limit 40 V</text>
          <line x1={0.4 * W} x2={0.4 * W} y1="0" y2={H} stroke="#8E949B" strokeDasharray="3 3" />
          <text x={0.4 * W + 6} y="10">switch off</text>
          <path d={switched ? spikePath(diode, W, H, vmax) : spikePath(diode, 0.4 * W / 0.4, H, vmax).split(' L').slice(0, 81).join(' L')} fill="none" stroke={switched && !diode ? '#B42318' : '#0b37c4'} strokeWidth="2.5" strokeLinejoin="round" />
          <text x={W / 2} y={H + 26} textAnchor="middle">time →</text>
        </g>
      </svg>
      <div className="lab-controls">
        <button type="button" className="btn btn-primary" onClick={() => setSwitched(true)} disabled={switched}>Switch the motor off</button>
        <button type="button" className="btn btn-ghost" onClick={() => setSwitched(false)} disabled={!switched}>Run it again</button>
      </div>
      <p className={`verdict ${switched ? diode ? 'good' : 'bad' : ''}`} role="status">{switched ? (diode ? 'The diode limits the peak to about 5.7 V.' : 'A spike of about 60 V: well over the transistor’s 40 V limit.') : 'Motor running.'}</p>
    </TryIt>
    <Prose>
      <h2>Servos and power</h2>
      <p>A servo has its own driver inside, so the signal wire can go straight to a pin. But its motor still pulls a burst of current when it starts, and that has to come from somewhere.</p>
    </Prose>
    <Activity title="Power a servo" first={2} goals={2}><ServoPower /></Activity>
    <Prose>
      <p>For the servo project, use a separate regulated supply rated for your servo’s voltage and stall current and <strong>join the grounds</strong>.</p>
      <div className="tip">Check the <a href="https://docs.arduino.cc/learn/electronics/servo-motors/" target="_blank" rel="noreferrer">Arduino servo guide</a> and your servo’s data sheet before powering the circuit.</div>
      <p>Put it into practice in <Link to="/projects/servo-dial">Servo dial</Link> and <Link to="/projects/fan">Fan controller</Link>.</p>
    </Prose>
  </Lesson>
}
