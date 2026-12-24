import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Lesson from '../components/Lesson'
import { Metrics, Pick, Prose, Slide, TryIt } from '../components/LessonKit'
import Plot from '../components/Plot'
import { compare } from '../sim/opamp'
import type { Question } from '../components/Quiz'

const ID = 'comparators'
const QUIZ: Question[] = [
  { text: 'What does a comparator output?', opts: ['The difference between two voltages', 'HIGH or LOW, depending on which input is higher', 'The average'], right: 1, why: 'It answers a yes or no question: is + above −?' },
  { text: 'A thermostat turns on at 19 °C and off at 21 °C. What’s that gap called?', opts: ['Hysteresis', 'Resonance', 'Gain'], right: 0, why: 'The two thresholds stop the heating from clicking on and off around one temperature.' },
  { text: 'An LM393 comparator’s output never goes HIGH. What did you probably forget?', opts: ['A pull-up resistor', 'A capacitor', 'A heatsink'], right: 0, why: 'Its output can only pull down to ground. A resistor to the supply pulls it up the rest of the time.' },
]
// A slow evening: the light falls, then rises, with flicker on top. The same every time.
const LIGHT = Array.from({ length: 401 }, (_, i) => 2.5 + 1.4 * Math.cos(i / 400 * 2 * Math.PI) + .13 * Math.sin(i * .9) + .08 * Math.sin(i * 2.3 + 1))

export default function Comparators() {
  const [threshold, setThreshold] = useState(4.5)
  const [gap, setGap] = useState(0)
  // The lamp is on when it's dark, so compare the inverted signal.
  const { out, switches } = useMemo(() => compare(LIGHT.map(v => 5 - v), 5 - threshold, gap), [threshold, gap])
  const good = threshold >= 2 && threshold <= 3
  return <Lesson id={ID} goals={3} quiz={QUIZ} lead="A comparator turns a changing voltage into a decision: on or off. It’s a street light deciding that it’s dark, without a microcontroller.">
    <Prose>
      <h2>Which one is higher?</h2>
      <p>A comparator looks like an op-amp, with + and − inputs, but it has no feedback to keep them equal. If + is even slightly higher than −, the output goes HIGH. If not, it goes LOW. Put a sensor on one input and a voltage from a potentiometer on the other, and the potentiometer sets the <strong>threshold</strong>.</p>
      <p>Real signals are never smooth. Clouds, flicker and electrical noise make them wobble. Near the threshold, every wobble is another decision.</p>
    </Prose>
    <TryIt lesson={ID} title="A calm street light" goals={[
      ['Set the threshold between 2 V and 3 V so the lamp comes on at dusk.', good],
      ['With no hysteresis, look at the output: get it to switch more than 6 times in one night.', good && gap === 0 && switches > 6],
      ['Add hysteresis until the lamp switches exactly twice: on at dusk, off at dawn.', good && gap > 0 && switches === 2],
    ]}>
      <Plot x={[0, 24]} y={[0, 5]} xTicks={[[0, 'Noon'], [6, '6 pm'], [12, 'Midnight'], [18, '6 am'], [24, 'Noon']]} yTicks={[[0, '0 V'], [2.5, '2.5'], [5, '5 V']]}
        label={`Light sensor voltage over a day, with the threshold at ${threshold} volts. The lamp switches ${switches} times.`}
        lines={[{ label: 'Light sensor', color: '#50efc7', points: LIGHT.map((v, i) => [i / 400 * 24, v]) }, { label: gap ? 'Two thresholds' : 'Threshold', color: '#fbbe68', dash: true, points: [[0, threshold + gap / 2], [24, threshold + gap / 2]] }]}>
        {(sx, sy) => <>
          {gap > 0 && <path d={`M${sx(0)} ${sy(threshold - gap / 2)}H${sx(24)}`} stroke="#fbbe68" strokeWidth="2.6" strokeDasharray="7 6" />}
          {out.map((on, i) => on && <rect key={i} x={sx(i / 400 * 24)} y={sy(.35)} width="1.6" height="13" fill="#ffdb70" />)}
        </>}
      </Plot>
      <div className="lab-controls">
        <Slide label="Threshold" value={threshold} min={.5} max={4.5} step={.1} unit="V" onChange={setThreshold} />
        <Pick label="Hysteresis" value={gap} options={[[0, 'None'], [.1, '0.1 V'], [.5, '0.5 V'], [1, '1 V']] as const} onChange={setGap} />
      </div>
      <Metrics items={[['Lamp switches', `${switches} ${switches === 1 ? 'time' : 'times'}`, switches === 2 ? 'good' : switches > 2 ? 'bad' : undefined], ['On below', `${(threshold - gap / 2).toFixed(2)} V`], ['Off above', `${(threshold + gap / 2).toFixed(2)} V`]]} />
      <p className="lab-note">The yellow strip at the bottom shows when the lamp is on. {gap === 0 && switches > 2 ? 'Gaps in it are the lamp flickering.' : ''}</p>
    </TryIt>
    <Prose>
      <h2>Hysteresis</h2>
      <p>The cure is two thresholds with a gap between them. Once the lamp is on, the light has to rise well past the switch-on point before it goes off. A wobble smaller than the gap changes nothing. In a circuit, one large resistor from the output back to the + input shifts the threshold each time the output flips. This is called a <strong>Schmitt trigger</strong>.</p>
      <p>You can do it in code as well:</p>
      <pre className="http">{'if (light < 300) lampOn = true;\nif (light > 400) lampOn = false;'}</pre>
      <h2>Parts to use</h2>
      <ul>
        <li><strong>LM393:</strong> two comparators in one chip. Its output needs a pull-up resistor of about 10 kΩ.</li>
        <li><strong>74HC14:</strong> six inverters with hysteresis built in. Good for cleaning up buttons and slow signals.</li>
        <li>An op-amp works as a slow comparator if you have a spare one.</li>
      </ul>
      <p>Put it all together in the <Link to="/projects/sound-switch">clap switch</Link>.</p>
    </Prose>
  </Lesson>
}
