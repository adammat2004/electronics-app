import { useState } from 'react'
import { Link } from 'react-router-dom'
import Lesson from '../components/Lesson'
import { Metrics, Prose, Slide, TryIt } from '../components/LessonKit'
import Plot from '../components/Plot'
import { curve } from '../sim/curve'
import { rms } from '../sim/ac'
import type { Question } from '../components/Quiz'

const ID = 'ac-signals'
const QUIZ: Question[] = [
  { text: 'An AC wave repeats every 20 ms. What is its frequency?', opts: ['20 Hz', '50 Hz', '200 Hz'], right: 1, why: 'f = 1 ÷ T = 1 ÷ 0.02 s = 50 Hz.' },
  { text: 'A sine wave peaks at 10 V. What DC voltage would heat a resistor just as much?', opts: ['5 V', '7.1 V', '10 V'], right: 1, why: 'RMS is the peak ÷ 1.414, so 7.1 V.' },
  { text: 'Two waves have the same frequency and are 180° apart. What do you get if you add them?', opts: ['Twice the voltage', 'They cancel', 'Twice the frequency'], right: 1, why: 'One is always as far up as the other is down. If they’re the same size, nothing is left.' },
]
const TRACE = [[0, '0'], [10, '10'], [20, '20'], [30, '30'], [40, '40 ms']] as const

export default function AcSignals() {
  const [freq, setFreq] = useState(25)
  const [peak, setPeak] = useState(8)
  const [phase, setPhase] = useState(0)
  const wave = (shift: number) => (ms: number) => peak * Math.sin(2 * Math.PI * freq * ms / 1000 - shift * Math.PI / 180)
  const sum = 2 * Math.abs(Math.cos(phase * Math.PI / 360)) * peak
  return <Lesson id={ID} goals={4} quiz={QUIZ} lead="A battery pushes steadily one way. The voltage from a generator, a microphone or a radio aerial swings back and forth. Three numbers describe that swing.">
    <Prose>
      <h2>DC and AC</h2>
      <p><strong>DC</strong> (direct current) flows one way, like water down a hill. <strong>AC</strong> (alternating current) keeps changing direction, like a tide. Batteries and solar panels give DC. Wall sockets give AC, and so do sound and radio signals.</p>
      <p>To describe a smooth AC wave you need its <strong>amplitude</strong> (how high it goes), its <strong>frequency</strong> (how many full swings per second, in hertz) and its <strong>phase</strong> (where in the swing it is, compared with another wave).</p>
      <div className="formula">f = 1 ÷ T &nbsp;&nbsp;&nbsp; V RMS = V peak ÷ 1.414</div>
    </Prose>
    <TryIt lesson={ID} title="Shape a wave" goals={[
      ['Set the frequency used by wall sockets in Europe, 50 Hz. One swing should take 20 ms.', freq === 50],
      ['Set the peak so that the RMS voltage is about 12 V.', Math.abs(rms(peak) - 12) < .3],
      ['Delay the second wave by a quarter of a swing (90°).', phase === 90],
      ['Delay it until the two waves cancel completely.', phase === 180],
    ]}>
      <Plot x={[0, 40]} y={[-20, 20]} xTicks={TRACE} yTicks={[[-20, '−20'], [-10, '−10'], [0, '0 V'], [10, '10'], [20, '20']]}
        label={`Two sine waves at ${freq} hertz with a peak of ${peak} volts. The second is ${phase} degrees behind.`}
        lines={[{ label: 'Wave A', color: '#50efc7', points: curve(0, 40, wave(0)) }, { label: `Wave B, ${phase}° behind`, color: '#fbbe68', points: curve(0, 40, wave(phase)) }]} />
      <div className="lab-controls">
        <Slide label="Frequency" value={freq} min={10} max={100} step={5} unit="Hz" onChange={setFreq} />
        <Slide label="Peak" value={peak} min={1} max={20} unit="V" onChange={setPeak} />
        <Slide label="Phase of B" value={phase} min={0} max={360} step={15} unit="°" onChange={setPhase} />
      </div>
      <Metrics items={[['One swing (T)', `${(1000 / freq).toFixed(1)} ms`], ['RMS', `${rms(peak).toFixed(1)} V`], ['A + B peaks at', `${sum.toFixed(1)} V`, phase === 180 ? 'good' : undefined]]} />
    </TryIt>
    <Prose>
      <h2>Why RMS?</h2>
      <p>An AC voltage spends most of its time below its peak, so quoting the peak would be misleading. <strong>RMS</strong> is the DC voltage that delivers the same power. When a socket says 230 V, that’s RMS. Its peak is about 325 V.</p>
      <div className="tip danger">Mains voltage can kill, and nothing in this course needs you to touch it. Your multimeter’s AC range is for low-voltage adapters and signals here.</div>
      <h2>Where phase shows up</h2>
      <ul>
        <li>Noise-cancelling headphones play a copy of the noise 180° out of phase.</li>
        <li>Stereo speakers wired the wrong way round cancel each other’s bass.</li>
        <li>In coils and capacitors, current and voltage are 90° apart. That’s next, in <Link to="/theory/impedance">Impedance and resonance</Link>.</li>
      </ul>
    </Prose>
  </Lesson>
}
