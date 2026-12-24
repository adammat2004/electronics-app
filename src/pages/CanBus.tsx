import { useState } from 'react'
import Lesson from '../components/Lesson'
import { Choice, Metrics, Pick, Prose, Slide, Tick, TryIt } from '../components/LessonKit'
import Plot from '../components/Plot'
import Traces from '../components/Traces'
import { arbitrate, hex } from '../sim/embedded'
import type { Question } from '../components/Quiz'

const ID = 'can-bus'
const QUIZ: Question[] = [
  { text: 'Messages 0x0A4 and 0x2F0 start at the same instant. Which gets through first?', opts: ['0x0A4', '0x2F0', 'Neither, they’re both ruined'], right: 0, why: 'The lower ID has a 0 where the other has a 1, and 0 wins on the wire. The loser waits and tries again.' },
  { text: 'What does the ID at the front of a CAN message say?', opts: ['Which computer it’s for', 'What the message is about', 'The time'], right: 1, why: 'Messages aren’t addressed to anyone. Every node hears “this is the wheel speed” and decides whether it cares.' },
  { text: 'Why send the signal on two wires that move in opposite directions?', opts: ['To send twice as much', 'Interference hits both equally, so the difference stays clean', 'One is a spare'], right: 1, why: 'The receiver only looks at the difference between CAN-H and CAN-L.' },
]
const NODES = [['Radio', 0x3d8], ['Engine', 0x1a0], ['Brakes', 0x224]] as const
const BRAKE_IDS = [[0x224, '0x224'], [0x1a0, '0x1A0'], [0x0a4, '0x0A4']] as const
const LEVELS = [0, 1, 1, 0, 1, 0, 0, 1, 0, 1]
/** The same noise lands on both wires. It’s fixed, so the picture doesn’t flicker. */
const NOISE = Array.from({ length: 100 }, (_, i) => Math.sin(i * 1.7) * .6 + Math.sin(i * .61 + 1) * .5)

export default function CanBus() {
  const [brake, setBrake] = useState<number>(0x224)
  const [radio, setRadio] = useState(false)
  const [engine, setEngine] = useState(false)
  const [noise, setNoise] = useState(0)
  const [wires, setWires] = useState<'one' | 'two'>('one')
  const ids = [radio ? NODES[0][1] : null, engine ? NODES[1][1] : null, brake]
  const r = arbitrate(ids), sending = ids.filter(i => i !== null).length
  const winner = r.winners.length === 1 ? NODES[r.winners[0]][0] : null
  const steps = (bits: number[]) => bits.map((b, i) => [i, b] as [number, number])
  // CAN-H rests at 2.5 V and rises to 3.5 for a 0, while CAN-L falls to 1.5.
  const points = NOISE.map((n, i) => {
    const low = LEVELS[Math.floor(i / 10)] === 0, wobble = n * noise
    const h = (low ? 3.5 : 2.5) + wobble, l = (low ? 1.5 : 2.5) + wobble
    return { h, l, seen: wires === 'two' ? h - l > .9 : h > 3, low }
  })
  const wrong = LEVELS.filter((_, i) => points[i * 10 + 5].seen !== points[i * 10 + 5].low).length
  return <Lesson id={ID} goals={5} quiz={QUIZ} lead="A modern car has dozens of small computers. Give each pair its own wires and you’d need a van to carry them. CAN bus joins them all to the same two wires, and sorts out who talks first without anyone in charge.">
    <Prose>
      <h2>Everyone hears everything</h2>
      <p>On <strong>CAN bus</strong>, short for controller area network, no message has an address. It starts with an <strong>ID</strong> that says what it’s about, then carries up to 8 bytes. Any node that cares about “brake pressed” listens for that ID and ignores the rest.</p>
      <p>What if two nodes start together? On this bus a 0 always beats a 1. Each node watches the wire while it sends its ID. If it sends a 1 and sees a 0, someone more important is talking, so it stops and waits. Nothing is lost. This is called <strong>arbitration</strong>.</p>
    </Prose>
    <TryIt lesson={ID} title="Who gets to talk?" goals={[
      ['Let the radio and the brakes start together, and see who wins.', radio && !engine && winner === 'Brakes'],
      ['Start the engine’s message too. The brakes now have to wait.', engine && winner === 'Engine'],
      ['Give the brake message an ID that beats everything.', radio && engine && winner === 'Brakes'],
    ]}>
      <Traces rows={[...NODES.map(([name], i) => ({ label: name, color: ids[i] === null ? '#4b5878' : r.winners.includes(i) ? '#50efc7' : '#fbbe68', steps: ids[i] === null ? [[0, 1]] as [number, number][] : [...steps(r.bus.slice(0, r.lost[i])), ...(r.lost[i] < 11 ? [[r.lost[i], 1]] as [number, number][] : [])] })), { label: 'Bus', color: '#fff', steps: steps(r.bus) }]}
        end={11} ticks={[[0, '0'], [11, '11 bits']]} label={winner ? `${winner} wins and keeps talking. The others stop at the first bit where they sent a 1 and saw a 0.` : 'Two nodes sent the same ID, so neither stopped.'} />
      <div className="lab-controls">
        <Tick label="Radio, 0x3D8" checked={radio} onChange={setRadio} />
        <Tick label="Engine, 0x1A0" checked={engine} onChange={setEngine} />
        <Pick label="Brake message ID" value={brake} options={BRAKE_IDS} onChange={setBrake} />
      </div>
      <Metrics items={[['Nodes talking', String(sending)], ['Goes first', winner ?? 'both: an error', winner === 'Brakes' ? 'good' : 'bad'], ['Its ID', winner ? `0x${hex(r.bus.reduce((n, b) => n * 2 + b, 0), 3)}` : 'used twice']]} />
      <p className="lab-note">A line that turns amber lost and went quiet. Two nodes must never share an ID.</p>
    </TryIt>
    <TryIt lesson={ID} first={3} title="Two wires against the noise" goals={[
      ['Listen on one wire and add noise until bits are read wrongly.', wires === 'one' && wrong > 0],
      ['Keep at least that much noise and use both wires instead.', wires === 'two' && noise >= .6 && !wrong],
    ]}>
      <Plot x={[0, 100]} y={[0, 5]} xTicks={[[0, ''], [50, ''], [100, '10 bits']]} yTicks={[[0, '0 V'], [2.5, '2.5'], [5, '5']]} label={`Voltages on CAN-H and CAN-L with ${noise.toFixed(1)} volts of noise. ${wrong} bits are read wrongly.`}
        lines={[{ label: 'CAN-H', color: '#fbbe68', points: points.map((p, i) => [i, p.h]) }, { label: 'CAN-L', color: '#50efc7', points: points.map((p, i) => [i, p.l]) }]} />
      <div className="lab-controls">
        <Slide label="Noise from the engine" value={noise} min={0} max={1.4} step={.1} text={`${noise.toFixed(1)} V`} onChange={setNoise} />
        <Choice label="Receiver listens to" value={wires} options={[['one', 'CAN-H only'], ['two', 'The difference']] as const} onChange={setWires} />
      </div>
      <Metrics items={[['Bits read wrongly', `${wrong} of 10`, wrong ? 'bad' : 'good']]} />
    </TryIt>
    <Prose>
      <h2>Wiring it up</h2>
      <ul>
        <li>Twist CAN-H and CAN-L together, so noise reaches both equally.</li>
        <li>Put a 120 Ω resistor across the pair at <strong>each end</strong>, and nowhere else. Without them the signal bounces back off the ends. With the power off, a healthy bus measures 60 Ω between the wires.</li>
        <li>A microcontroller needs a <strong>transceiver</strong> chip to drive the wires. An ESP32 has the rest built in. An Uno also needs an MCP2515.</li>
      </ul>
      <p className="danger">Practise on your own small bus of two boards. Never send messages on the bus of a car that anyone drives: a wrong one can affect the brakes or steering.</p>
      <p>The same bus runs lifts, tractors, wheelchairs and factory robots.</p>
    </Prose>
  </Lesson>
}
