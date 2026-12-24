import { useState } from 'react'
import { Link } from 'react-router-dom'
import Lesson from '../components/Lesson'
import { Choice, Metrics, Prose, Slide, Sort, Tick, TryIt } from '../components/LessonKit'
import { sorted, type SortCase } from '../content/sort'
import { pickup } from '../sim/field'
import type { Question } from '../components/Quiz'

const ID = 'electrical-noise'
const QUIZ: Question[] = [
  { text: 'Every noise problem has three parts. Which are they?', opts: ['Voltage, current and power', 'A source, a path and a victim', 'Red, black and ground'], right: 1, why: 'Weaken any one of the three and the problem goes. The path is often the cheapest.' },
  { text: 'Why does twisting two wires together help?', opts: ['It makes them stronger', 'It shrinks the loop between them, and each twist cancels the one before', 'It lowers their resistance'], right: 1, why: 'A wide loop is an antenna for magnetic fields.' },
  { text: 'A sensor reads 40 mV too high whenever the motor runs. What do you check first?', opts: ['Whether they share a ground wire', 'The sensor’s datasheet', 'The code'], right: 0, why: 'A steady shift that follows the current is the mark of a shared ground.' },
]
const PATHS: SortCase[] = [
  ['The reading shifts by the same amount whenever the pump is on', 'Shared wire', 'The pump’s current lifts the ground that the sensor measures from.'],
  ['The noise grows when the sensor cable lies beside the motor cable', 'Nearby field', 'Move them apart and it fades. Cross them at right angles if they must meet.'],
  ['The screen flickers when a phone call comes in across the room', 'Radio wave', 'It’s metres away with nothing connected. Long wires act as antennas.'],
  ['The chip restarts each time the motor starts', 'Shared wire', 'The supply dips. Give the chip its own capacitor, or its own regulator.'],
]

export default function ElectricalNoise() {
  const [amps, setAmps] = useState(1)
  const [star, setStar] = useState(false)
  const [area, setArea] = useState(40)
  const [gap, setGap] = useState(1)
  const [twisted, setTwisted] = useState(false)
  const [paths, setPaths] = useState<Record<number, string>>({})
  const shift = star ? 0 : amps * 40, noise = pickup(area, gap, twisted)
  return <Lesson id={ID} goals={6} quiz={QUIZ} lead="It worked on the bench. Then you added a motor, and the sensor went mad. Nothing is broken. One part of your circuit is talking to another by a route you didn’t draw.">
    <Prose>
      <h2>Source, path, victim</h2>
      <p>Anything that switches current quickly is a <strong>source</strong>: motors, relays, PWM, switching regulators. Anything that measures small voltages is a <strong>victim</strong>. Between them there’s always a <strong>path</strong>. Find it, and the fix is usually a bit of wire or a 10-cent capacitor.</p>
      <h2>Path one: a shared wire</h2>
      <p>Every wire has a little resistance. On paper all grounds are the same point, but push 2 A through 40 mΩ and one end sits 80 mV above the other. If a sensor uses that wire as its zero, it’s now measuring from the wrong place.</p>
    </Prose>
    <TryIt lesson={ID} title="Move the ground" goals={[
      ['Raise the motor’s current until the sensor is off by 100 mV or more.', !star && shift >= 100],
      ['Keep the motor just as strong and give the sensor its own ground wire.', star && amps >= 2.5],
    ]}>
      <svg className="lab-diagram" viewBox="0 0 560 220" role="img" aria-label={star ? 'The sensor and the motor each have a ground wire of their own to the battery.' : 'The sensor and the motor share one ground wire to the battery.'}>
        <g fill="none" strokeWidth="4"><path d="M440 88V180H110" stroke="#c93a2b" /><path d={star ? 'M270 88V150H110' : 'M270 88V180'} stroke="#0b37c4" /></g>
        <rect x="30" y="130" width="80" height="70" rx="4" fill="#22283a" /><text x="70" y="171" textAnchor="middle" style={{ fill: '#fff' }}>0 V</text>
        <rect x="215" y="35" width="110" height="54" rx="5" fill="#0b37c4" /><text x="270" y="68" textAnchor="middle" style={{ fill: '#fff' }}>Sensor</text>
        <rect x="385" y="35" width="110" height="54" rx="5" fill="#c93a2b" /><text x="440" y="68" textAnchor="middle" style={{ fill: '#fff' }}>Motor</text>
        <text x="345" y="206" textAnchor="middle">{amps.toFixed(1)} A</text>
      </svg>
      <div className="lab-controls">
        <Slide label="Motor current" value={amps} min={0} max={4} step={.5} unit="A" onChange={setAmps} />
        <Choice label="Ground wires" value={star} options={[[false, 'Shared'], [true, 'One each']] as const} onChange={setStar} />
      </div>
      <Metrics items={[['Sensor’s ground sits at', `${shift.toFixed(0)} mV`, shift >= 20 ? 'bad' : 'good'], ['On a 10 mV/°C thermometer', `${(shift / 10).toFixed(0)} °C wrong`, shift >= 20 ? 'bad' : 'good']]} />
      <p className="lab-note">All the grounds still meet, but at a single point by the battery. That’s called a star ground.</p>
    </TryIt>
    <Prose>
      <h2>Path two: a field in the air</h2>
      <p>A changing current makes a changing magnetic field, and that field pushes a voltage into any loop of wire nearby. You’ve seen this on purpose, in a transformer. A sensor wire and its ground lying apart on your desk make a loop too.</p>
    </Prose>
    <TryIt lesson={ID} first={2} title="Shrink the loop" goals={[
      ['Move the cable away from the motor wires until the pickup is under 10 mV.', !twisted && noise < 10],
      ['Bring it back to 1 cm, and get under 5 mV by laying the wires neatly together.', !twisted && gap === 1 && noise < 5],
      ['Leave a loose 40 cm² and twist the pair instead.', twisted && gap === 1 && area >= 40],
    ]}>
      <div className="lab-controls">
        <Slide label="Area between the two wires" value={area} min={1} max={60} unit="cm²" onChange={setArea} />
        <Slide label="Distance from the motor wires" value={gap} min={1} max={20} unit="cm" onChange={setGap} />
        <Tick label="Twist the pair" checked={twisted} onChange={setTwisted} />
      </div>
      <Metrics items={[['Picked up', `${noise.toFixed(1)} mV`, noise < 5 ? 'good' : noise > 20 ? 'bad' : undefined]]} />
      <p className="lab-note">A simplified sum: twice the area gives twice the noise, and twice the distance gives half.</p>
    </TryIt>
    <TryIt lesson={ID} first={5} title="Find the path" goals={[['Say how the noise gets in.', sorted(PATHS, paths)]]}>
      <Sort cases={PATHS} options={['Shared wire', 'Nearby field', 'Radio wave']} answers={paths} onAnswer={setPaths} />
    </TryIt>
    <Prose>
      <h2>Fixes, cheapest first</h2>
      <ol>
        <li>Separate the grounds and supplies of noisy and quiet parts.</li>
        <li>Put a 100 nF capacitor beside every chip, as you did when you <Link to="/theory/pcb-design">designed a board</Link>, and one across each motor’s terminals.</li>
        <li>Move the wires apart, and twist each signal with its ground.</li>
        <li>Slow down edges that don’t need to be fast.</li>
        <li>Add a filter at the victim.</li>
        <li>Add a shield, with its screen connected at one end only.</li>
      </ol>
      <p>Making equipment that neither disturbs others nor is disturbed is called <strong>electromagnetic compatibility</strong>, or EMC. Everything sold in Europe with a CE mark has to meet limits for both.</p>
    </Prose>
  </Lesson>
}
