import { useMemo, useState } from 'react'
import Lesson from '../components/Lesson'
import { Metrics, Prose, Slide, TryIt } from '../components/LessonKit'
import Plot from '../components/Plot'
import { blendTilt } from '../sim/motion'
import type { Question } from '../components/Quiz'

const ID = 'motion-sensors'
const QUIZ: Question[] = [
  { text: 'What does an accelerometer read when it lies still on a table?', opts: ['0 g', '1 g, upwards', 'It depends on the table'], right: 1, why: 'It can’t tell standing still in gravity from accelerating upwards. That’s why it can measure tilt.' },
  { text: 'Why does an angle from a gyroscope alone go wrong?', opts: ['It’s too slow', 'Small errors add up over time', 'It’s disturbed by magnets'], right: 1, why: 'You add up its turning speed. If it’s wrong by 1° a second, after a minute you’re 60° out.' },
  { text: 'What does a complementary filter trust for fast movement?', opts: ['The gyroscope', 'The accelerometer', 'Neither'], right: 0, why: 'The gyro is smooth over short times. The accelerometer slowly pulls the answer back to the truth.' },
]
const STEPS = [0, .8, .9, .95, .96, .97, .98, .99, .995, .998, 1]

export default function MotionSensors() {
  const [tilt, setTilt] = useState(0)
  const [level, setLevel] = useState(1)
  const trust = STEPS[level]
  const r = useMemo(() => blendTilt(trust), [trust])
  const x = Math.sin(tilt * Math.PI / 180), z = Math.cos(tilt * Math.PI / 180)
  const thin = r.points.filter((_, i) => i % 3 === 0)
  return <Lesson id={ID} goals={5} quiz={QUIZ} lead="Your phone knows which way is up. So does a drone, a step counter and a self-balancing scooter. They all use the same €3 chip, and the same trick to turn two bad answers into one good one.">
    <Prose>
      <h2>Feeling gravity</h2>
      <p>An <strong>accelerometer</strong> measures push along three directions: x, y and z. Lying flat, it feels 1 g on z and nothing on x. Tilt it and part of gravity moves from z to x. From the two you can work out the angle:</p>
      <div className="formula">angle = atan2(x, z)</div>
    </Prose>
    <TryIt lesson={ID} title="Tilt the sensor" goals={[
      ['Tilt it until x feels exactly half of gravity. What’s the angle?', Math.abs(x - .5) < .01],
      ['Stand it on its edge, so that z feels nothing at all.', Math.abs(z) < .01],
    ]}>
      <svg className="lab-diagram" viewBox="0 0 560 200" role="img" aria-label={`A sensor tilted by ${tilt} degrees. It feels ${x.toFixed(2)} g along x and ${z.toFixed(2)} g along z.`}>
        <g transform={`rotate(${tilt} 280 105)`}>
          <rect x="190" y="88" width="180" height="34" rx="4" fill="#0b37c4" /><rect x="255" y="76" width="50" height="14" rx="2" fill="#22283a" />
          <path d="M370 105H420m-9 -6l9 6l-9 6M280 76V36m-6 9l6 -9l6 9" fill="none" stroke="#c76a1b" strokeWidth="3" />
          <text x="428" y="111">x</text><text x="291" y="46">z</text>
        </g>
        <path d="M70 60V150m-7 -11l7 11l7 -11" fill="none" stroke="#22283a" strokeWidth="3" /><text x="70" y="48" textAnchor="middle">gravity</text>
      </svg>
      <div className="lab-controls"><Slide label="Tilt" value={tilt} min={0} max={90} unit="°" onChange={setTilt} /></div>
      <Metrics items={[['x', `${x.toFixed(2)} g`, Math.abs(x - .5) < .01 ? 'good' : undefined], ['z', `${z.toFixed(2)} g`], ['atan2(x, z)', `${tilt}°`]]} />
    </TryIt>
    <Prose>
      <h2>Two sensors, two weaknesses</h2>
      <ul>
        <li>The <strong>accelerometer</strong> always knows roughly where down is, but every shake and bump looks like gravity too. Its angle jumps about.</li>
        <li>The <strong>gyroscope</strong> measures turning speed. Add that up and you get a beautifully smooth angle that slowly slides away from the truth.</li>
      </ul>
      <p>A <strong>complementary filter</strong> takes the smooth movement from the gyro and lets the accelerometer pull gently on the result:</p>
      <pre className="http">{'angle = 0.98 * (angle + gyro * dt) + 0.02 * accelAngle;'}</pre>
    </Prose>
    <TryIt lesson={ID} first={2} title="Blend them" goals={[
      ['Use only the accelerometer, and look at the shaking.', trust === 0],
      ['Use only the gyro, and watch it drift away by more than 15°.', trust === 1 && r.bias > 15],
      ['Find a blend that stays within 1.5° of the real angle on average.', r.off < 1.5],
    ]}>
      <Plot x={[0, 20]} y={[-45, 60]} xTicks={[[0, '0'], [10, '10'], [20, '20 s']]} yTicks={[[-40, '−40'], [0, '0°'], [40, '40']]} label={`The blended angle is ${r.off.toFixed(1)} degrees off on average.`}
        lines={[{ label: 'Your blend', color: '#fbbe68', points: thin.map(p => [p.t, p.blended]) }, { label: 'Real angle', color: '#50efc7', points: thin.map(p => [p.t, p.real]) }]} />
      <div className="lab-controls"><Slide label="Trust in the gyro" value={level} min={0} max={STEPS.length - 1} text={trust === 0 ? 'none, accelerometer only' : trust === 1 ? 'all, gyro only' : `${(trust * 100).toFixed(1)}%`} onChange={setLevel} /></div>
      <Metrics items={[['Off by, on average', `${r.off.toFixed(1)}°`, r.off < 1.5 ? 'good' : 'bad'], ['Of which drift', `${r.bias.toFixed(1)}°`], ['And shaking', `${r.shake.toFixed(1)}°`]]} />
      <p className="lab-note">The blend happens 50 times a second, so even 95% trust in the gyro lets the accelerometer correct it within half a second.</p>
    </TryIt>
    <Prose>
      <h2>On your desk</h2>
      <p>The <strong>MPU-6050</strong> has both sensors and speaks I2C, so it needs four wires. Before you use it, lay it flat and still, average 500 gyro readings, and subtract that average from then on. That removes most of the drift.</p>
      <p>Neither sensor can feel which way is north. For that, some chips add a magnetometer: a compass.</p>
    </Prose>
  </Lesson>
}
