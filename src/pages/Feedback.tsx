import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Lesson from '../components/Lesson'
import { Metrics, Pick, Prose, Slide, TryIt } from '../components/LessonKit'
import Plot from '../components/Plot'
import { simulateHeater, type HeatMode } from '../sim/pid'
import type { Question } from '../components/Quiz'

const ID = 'feedback'
const QUIZ: Question[] = [
  { text: 'What makes a system closed loop?', opts: ['It measures its own result and corrects it', 'It runs in a loop() function', 'It’s sealed'], right: 0, why: 'A toaster on a timer is open loop. A thermostat measures the room and reacts, so it’s closed loop.' },
  { text: 'Your heater always settles 4 °C below the target. Which term fixes that?', opts: ['P', 'I', 'D'], right: 1, why: 'I keeps adding up the leftover error until there’s none.' },
  { text: 'Your robot arm swings past its target and wobbles. What do you add?', opts: ['More P', 'More I', 'Some D'], right: 2, why: 'D pushes against fast movement, so it slows down before it arrives.' },
]
const TARGET = 50

export default function Feedback() {
  const [mode, setMode] = useState<HeatMode>('off')
  const [p, setP] = useState(2)
  const m = useMemo(() => simulateHeater(mode, p, TARGET), [mode, p])
  const off = TARGET - m.average
  return <Lesson id={ID} goals={4} quiz={QUIZ} lead="Tell a heater to run at half power and you don’t know how hot it will get. Measure the temperature and correct as you go, and it lands where you want. That idea, feedback, keeps drones level and cars at a steady speed.">
    <Prose>
      <h2>Measure, compare, correct</h2>
      <p>Every feedback loop repeats three steps: <strong>measure</strong> the result, <strong>compare</strong> it with the target to get the <strong>error</strong>, then <strong>act</strong> to make the error smaller. The simplest version is a thermostat: full on when it’s cold, off when it’s warm.</p>
      <p>A better one asks how big the error is. PID control adds up three answers:</p>
      <ul>
        <li><strong>P, proportional:</strong> push harder when you’re further away.</li>
        <li><strong>I, integral:</strong> push harder the longer you’ve been wrong.</li>
        <li><strong>D, derivative:</strong> ease off when you’re closing in fast.</li>
      </ul>
      <div className="formula">output = P × error + I × sum of errors + D × change in error</div>
    </Prose>
    <TryIt lesson={ID} title="Hold a box at 50 °C" goals={[
      ['Use on-off control and see the temperature swing by more than 2 °C.', mode === 'onoff' && m.swing > 2],
      ['Switch to P only. It’s smooth, but it stops short of 50 °C.', mode === 'p' && off > 2],
      ['Get P alone to within 4 °C by raising it.', mode === 'p' && off < 4],
      ['Add I and land within half a degree.', mode === 'pi' && Math.abs(off) <= .5 && m.swing < 1],
    ]}>
      <Plot x={[0, 40]} y={[20, 60]} xTicks={[[0, '0'], [10, '10'], [20, '20'], [30, '30'], [40, '40 min']]} yTicks={[[20, '20°'], [30, '30°'], [40, '40°'], [50, '50°'], [60, '60°']]}
        label={`Temperature over 40 minutes. It ends at an average of ${m.average.toFixed(1)} degrees and swings by ${m.swing.toFixed(1)}.`}
        lines={[{ label: 'Target', color: '#7fa0ff', dash: true, points: [[0, TARGET], [40, TARGET]] }, { label: 'Heater power', color: '#7a5a3a', points: m.points.map(q => [q.t, 20 + q.power * 12]) }, { label: 'Temperature', color: '#50efc7', points: m.points.map(q => [q.t, q.temp]) }]} />
      <div className="lab-controls">
        <Pick label="Controller" value={mode} options={[['off', 'Heater off'], ['onoff', 'On and off'], ['p', 'P only'], ['pi', 'P and I']] as const} onChange={setMode} />
        <Slide label="P" value={p} min={1} max={20} unit="% per °C" onChange={setP} />
      </div>
      <Metrics items={[['Average at the end', `${m.average.toFixed(1)} °C`, Math.abs(off) <= .5 ? 'good' : undefined], ['Swing', `${m.swing.toFixed(1)} °C`, mode === 'off' ? undefined : m.swing < 1 ? 'good' : 'bad'], ['Heater', mode === 'off' ? 'Off' : mode === 'onoff' ? `${m.switches} switches` : 'Smooth']]} />
      <p className="lab-note">{mode === 'off' ? 'With the heater off, the box stays at room temperature.' : mode === 'onoff' ? 'The sensor is slower than the air, so the heater always reacts late. Hence the waves.' : mode === 'p' ? 'Holding 50 °C takes half power. P only gives power when there’s an error, so some error has to stay.' : 'The sum of past errors now supplies the half power that holds 50 °C.'}</p>
    </TryIt>
    <Prose>
      <h2>In a sketch</h2>
      <pre className="http">{'float error = target - readTemperature();\nif (output > 0 && output < 255) sum += error * dt;\nfloat change = (error - lastError) / dt;\noutput = P * error + I * sum + D * change;\nlastError = error;\nanalogWrite(heaterPin, constrain(output, 0, 255));'}</pre>
      <p>The second line matters. If the heater is already flat out, stop adding to the sum. Otherwise it keeps growing, and the box shoots far past the target. That’s called <strong>wind-up</strong>.</p>
      <h2>Tuning by hand</h2>
      <ol>
        <li>Set I and D to zero. Raise P until it responds quickly and just starts to overshoot.</li>
        <li>Add D until the overshoot calms down. Slow things such as heaters rarely need it.</li>
        <li>Add I slowly until the last bit of error goes away.</li>
      </ol>
      <div className="tip danger">Anything that heats needs a separate thermal cut-out that works even if your code crashes.</div>
      <p>Tune all three terms on the <Link to="/projects/steady-arm">steady arm</Link>.</p>
    </Prose>
  </Lesson>
}
