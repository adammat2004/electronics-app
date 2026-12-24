import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Lesson from '../components/Lesson'
import { Choice, Metrics, Pick, Prose, Slide, TryIt } from '../components/LessonKit'
import Plot from '../components/Plot'
import { constellation, MESSAGE, sendBits, type Modulation as Kind } from '../sim/signals'
import type { Question } from '../components/Quiz'

const ID = 'modulation'
const QUIZ: Question[] = [
  { text: 'What does frequency-shift keying change to send a 1 or a 0?', opts: ['The height of the wave', 'How quickly the wave repeats', 'The antenna'], right: 1, why: 'One frequency means 0 and a slightly different one means 1.' },
  { text: 'You walk away from your router. Why does Wi-Fi slow down before it cuts out?', opts: ['The waves travel more slowly', 'It switches to fewer bits per symbol, which survive more noise', 'More people are using it'], right: 1, why: 'Fewer, wider-spaced points are easier to tell apart. The router changes this many times a second.' },
  { text: 'Why put a signal on a high-frequency carrier at all?', opts: ['So a small antenna can send it', 'So nobody can listen in', 'To save power'], right: 0, why: 'An antenna should be about a quarter of a wavelength long. For a 1,000 Hz sound that would be 75 km.' },
]
const KINDS = [['ask', 'Strength (ASK)'], ['fsk', 'Frequency (FSK)'], ['psk', 'Phase (PSK)']] as const

export default function Modulation() {
  const [kind, setKind] = useState<Kind>('ask')
  const [strength, setStrength] = useState(100)
  const [noise, setNoise] = useState(0)
  const [bits, setBits] = useState<2 | 4 | 6 | 8>(2)
  const [hiss, setHiss] = useState(2)
  const r = useMemo(() => sendBits(kind, strength / 100, noise / 10), [kind, strength, noise])
  const c = useMemo(() => constellation(bits, hiss / 100), [bits, hiss])
  return <Lesson id={ID} goals={6} quiz={QUIZ} lead="A plain radio wave says nothing except “I’m here”. To carry a message, something about it has to change. There are only three things you can change, and every radio from a car key to 5G uses them.">
    <Prose>
      <h2>Three ways to wave</h2>
      <ul>
        <li><strong>Strength.</strong> Turn the wave up for a 1 and off for a 0. It’s called amplitude-shift keying, or ASK. Car keys and cheap 433 MHz modules use it.</li>
        <li><strong>Frequency.</strong> Send a slightly faster wave for a 1. That’s FSK, used by Bluetooth and many sensor radios.</li>
        <li><strong>Phase.</strong> Flip the wave upside down for a 1. That’s PSK, used by GPS and as part of Wi-Fi.</li>
      </ul>
      <p>The steady wave underneath is the <strong>carrier</strong>. AM and FM radio do the first two with music in place of bits, as you heard in the <Link to="/projects/radio-tuner">radio tuner</Link>.</p>
    </Prose>
    <TryIt lesson={ID} title="Send eight bits through the air" goals={[
      ['Send the message by strength with a clear signal, and check that it all arrives.', kind === 'ask' && strength === 100 && !r.wrong],
      ['Walk away: weaken the signal until ASK gets bits wrong.', kind === 'ask' && r.wrong > 0],
      ['Keep it just as weak and find a method that still works.', kind !== 'ask' && strength <= 50 && !r.wrong],
    ]}>
      <Plot x={[0, MESSAGE.length]} y={[-1.6, 1.6]} xTicks={MESSAGE.map((b, i) => [i + .5, String(b)] as const)} yTicks={[[-1, ''], [0, '0'], [1, '']]} label={`Eight bits sent by ${KINDS.find(([id]) => id === kind)![1]}. ${r.wrong} arrive wrong.`}
        lines={[{ label: 'Received signal', color: '#50efc7', points: r.got.map((v, i) => [i / 40, v]) }]} />
      <div className="lab-controls">
        <Choice label="Change the wave’s" value={kind} options={KINDS} onChange={setKind} />
        <Slide label="Signal strength" value={strength} min={20} max={100} step={5} unit="%" onChange={setStrength} />
        <Slide label="Noise" value={noise} min={0} max={15} onChange={setNoise} />
      </div>
      <Metrics items={[['Sent', MESSAGE.join(' ')], ['Received', r.read.join(' '), r.wrong ? 'bad' : 'good'], ['Wrong bits', String(r.wrong), r.wrong ? 'bad' : 'good']]} />
      <p className="lab-note">The ASK receiver decides at half of full strength. Real ones adjust that level as they go, which helps, but a sudden fade still fools them.</p>
    </TryIt>
    <Prose>
      <h2>More bits in every beat</h2>
      <p>Combine strength and phase and you get more than two choices. With 4 combinations each beat, or <strong>symbol</strong>, carries 2 bits. With 256 it carries 8. Drawn as dots on a map, these choices are called a <strong>constellation</strong>, and the method is <strong>QAM</strong>.</p>
      <p>Noise nudges every dot a little. If it lands nearer to a neighbour, the bits are read wrongly.</p>
    </Prose>
    <TryIt lesson={ID} first={3} title="How many dots can you tell apart?" goals={[
      ['With noise at 2%, send 8 bits per symbol without mistakes.', bits === 8 && hiss === 2 && !c.wrong],
      ['Raise the noise to 10% and see what happens to them.', bits === 8 && hiss === 10],
      ['Stay at 10% and find the most bits that still get through cleanly.', hiss === 10 && bits === 4],
    ]}>
      <svg className="scope-screen" viewBox="0 0 320 320" style={{ maxWidth: 380 }} role="img" aria-label={`${2 ** bits} positions with ${hiss} percent noise. ${c.wrong} of 200 symbols land nearest to the wrong one.`}>
        <path d="M160 10V310M10 160H310" stroke="#39435d" />
        {c.grid.map(([x, y]) => <circle key={`${x},${y}`} cx={160 + x * 125} cy={160 - y * 125} r="3.5" fill="none" stroke="#8d9bbd" />)}
        {c.points.map((p, i) => <circle key={i} cx={160 + p.x * 125} cy={160 - p.y * 125} r="2.4" fill={p.ok ? '#50efc7' : '#ff6b5e'} />)}
      </svg>
      <div className="lab-controls">
        <Pick label="Bits per symbol" value={bits} options={[[2, '2 (4 positions)'], [4, '4 (16 positions)'], [6, '6 (64 positions)'], [8, '8 (256 positions)']] as const} onChange={setBits} />
        <Slide label="Noise" value={hiss} min={2} max={30} unit="%" onChange={setHiss} />
      </div>
      <Metrics items={[['Symbols misread', `${c.wrong} of 200`, c.wrong ? 'bad' : 'good'], ['Speed compared with 2 bits', `${bits / 2}×`]]} />
    </TryIt>
    <Prose>
      <h2>Choosing for a project</h2>
      <ul>
        <li>For a doorbell or a socket remote, ASK is cheap and good enough.</li>
        <li>For a sensor that has to be reliable, take an FSK module such as the RFM69.</li>
        <li>For kilometres on a coin cell, use LoRa. It sweeps the frequency up and down, so a receiver can find it even below the noise.</li>
      </ul>
    </Prose>
  </Lesson>
}
