import { useState } from 'react'
import { Link } from 'react-router-dom'
import Lesson from '../components/Lesson'
import { Metrics, Pick, Prose, Slide, TryIt } from '../components/LessonKit'
import Plot from '../components/Plot'
import { WIRE } from '../components/Symbols'
import { curve } from '../sim/curve'
import { clamp, gainOf } from '../sim/opamp'
import type { Question } from '../components/Quiz'

const ID = 'op-amps'
const QUIZ: Question[] = [
  { text: 'RF is 99 kΩ and RG is 1 kΩ. What is the gain?', opts: ['99', '100', '1000'], right: 1, why: 'Gain = 1 + 99 ÷ 1 = 100.' },
  { text: 'You need 6 V out of an op-amp that runs on 5 V. What do you get?', opts: ['6 V', '5 V at most', '0 V'], right: 1, why: 'An op-amp can’t go beyond its supply. The signal clips.' },
  { text: 'Why put a gain-of-1 op-amp after a voltage divider?', opts: ['To raise the voltage', 'So the load doesn’t drag the divider’s voltage down', 'To save power'], right: 1, why: 'The input takes almost no current, and the output can supply plenty. It’s called a buffer.' },
]

export default function OpAmps() {
  const [rf, setRf] = useState(1)
  const [mV, setMV] = useState(20)
  const [supply, setSupply] = useState(5)
  const gain = gainOf(rf, 1)
  const ideal = mV / 1000 * gain
  const out = clamp(ideal, 0, supply)
  const clipped = ideal > supply
  return <Lesson id={ID} goals={4} quiz={QUIZ} lead="Many sensors whisper. A microphone or a load cell gives a few thousandths of a volt. An op-amp makes that signal bigger, and two resistors decide by exactly how much.">
    <Prose>
      <h2>Two rules</h2>
      <p>An op-amp has two inputs, + and −, and one output. It multiplies the difference between its inputs by a huge number. Used alone that’s not much help, so you feed part of the output back to the − input. Then two simple rules tell you nearly everything:</p>
      <ol>
        <li>No current flows into the inputs.</li>
        <li>The output does whatever it takes to make the two inputs equal.</li>
      </ol>
      <p>With RF and RG as a voltage divider, the output has to rise until the divider’s middle matches the + input. That sets the gain.</p>
      <div className="formula">gain = 1 + RF ÷ RG</div>
    </Prose>
    <TryIt lesson={ID} title="Amplify a small sensor signal" goals={[
      ['Set a gain of 101.', rf === 100],
      ['Turn a 40 mV signal into about 4 V.', mV === 40 && !clipped && Math.abs(out - 4) < .2],
      ['Push the output into the supply so that it clips.', clipped],
      ['Buffer it: set RF to 0 and get a gain of exactly 1.', rf === 0],
    ]}>
      <svg className="lab-diagram" viewBox="0 0 480 230" role="img" aria-label={`Op-amp amplifier with RF ${rf} kilohms and RG 1 kilohm. ${mV} millivolts in, ${out.toFixed(2)} volts out.`}>
        <g fill="none" stroke={WIRE} strokeWidth="3" strokeLinejoin="round">
          <path d="M60 60H180M300 85H420M350 85V170H270M210 170H150V110H180M150 170V178M150 212V218M136 218H164" />
          <path d="M180 30L300 85L180 140Z" fill="#fff" />
          <rect x="210" y="159" width="60" height="22" fill="#fff" /><rect x="139" y="178" width="22" height="34" fill="#fff" />
        </g>
        <text x="190" y="66" style={{ fontSize: 20 }}>+</text><text x="190" y="116" style={{ fontSize: 20 }}>−</text>
        <text x="60" y="46">In {mV} mV</text><text x="370" y="70">{out.toFixed(2)} V</text>
        <text x="240" y="204" textAnchor="middle">RF {rf ? `${rf} kΩ` : 'wire'}</text><text x="130" y="202" textAnchor="end">RG 1 kΩ</text>
      </svg>
      <Plot x={[0, 100]} y={[0, 10]} xTicks={[[0, '0'], [50, '50'], [100, '100 mV in']]} yTicks={[[0, '0 V'], [5, '5 V'], [10, '10 V']]} label={`Output against input. The output flattens at the ${supply} volt supply.`}
        lines={[{ label: 'Output', color: '#50efc7', points: curve(0, 100, v => clamp(v / 1000 * gain, 0, supply)) }]}>
        {(sx, sy) => <circle cx={sx(mV)} cy={sy(out)} r="8" fill={clipped ? '#ff6b5e' : '#fbbe68'} stroke="#10131f" strokeWidth="2.5" />}
      </Plot>
      <div className="lab-controls">
        <Slide label="Sensor signal" value={mV} min={0} max={100} step={5} unit="mV" onChange={setMV} />
        <Pick label="RF" value={rf} options={[[0, '0 (a wire)'], [1, '1 kΩ'], [10, '10 kΩ'], [47, '47 kΩ'], [100, '100 kΩ'], [220, '220 kΩ']] as const} onChange={setRf} />
        <Pick label="Supply" value={supply} options={[[5, '5 V'], [9, '9 V']] as const} onChange={setSupply} />
      </div>
      <Metrics items={[['Gain', `${gain}×`], ['Wants to give', `${ideal.toFixed(2)} V`], ['Gives', `${out.toFixed(2)} V`, clipped ? 'bad' : 'good']]} />
    </TryIt>
    <Prose>
      <h2>Choosing a real one</h2>
      <ul>
        <li><strong>Rail to rail.</strong> The famous LM358 can’t get within about 1.5 V of its + supply. On 5 V it stops at about 3.5 V. An MCP6002 gets almost all the way.</li>
        <li><strong>Speed.</strong> Gain and bandwidth trade off. An op-amp with a 1 MHz gain-bandwidth product and a gain of 100 works up to about 10 kHz.</li>
        <li><strong>Offset.</strong> A few millivolts of error at the input is multiplied by the gain too. Scales and thermocouples need a precision part.</li>
      </ul>
      <p>Amplify a microphone in the <Link to="/projects/sound-switch">clap switch</Link>, or filter noise in the <Link to="/projects/active-filter">active filter</Link>.</p>
    </Prose>
  </Lesson>
}
