import { useMemo } from 'react'
import Lab, { type Experiment } from './Lab'
import { useExperiment } from './useExperiment'
import Plot from '../components/Plot'
import { Metrics, Pick, Slide, Tick } from '../components/LessonKit'
import { blendTilt, hover, MIX } from '../sim/motion'

const INITIAL = { throttle: 20, roll: [1, 1, 1, 1], pitch: [1, 1, 1, 1], yaw: [1, 1, 1, 1], trust: 1, p: 4, d: 0, gust: false, camera: false }
const MOTORS = ['Front left', 'Front right', 'Back left', 'Back right'], AXES = [['roll', 'Lean right'], ['pitch', 'Lean forwards'], ['yaw', 'Turn clockwise']] as const
/** Full thrust of one motor, in grams. */
const FULL = 350

export default function DroneHover() {
  const [s, change, reset] = useExperiment('drone-hover', INITIAL)
  const { throttle, trust, p, d, gust, camera } = s
  const weight = camera ? 620 : 500, lift = 4 * FULL * throttle / 100, balance = lift - weight
  const bench = useMemo(() => blendTilt(trust), [trust])
  const flight = useMemo(() => hover({ p, d, trust, gust, start: gust ? 0 : 15 }), [p, d, trust, gust])
  const mixed = AXES.filter(([id]) => s[id].every((v, i) => v === MIX[id][i]))
  const missing = AXES.find(([id]) => !mixed.some(([m]) => m === id))
  const height = Math.abs(balance) > weight * .04 ? balance > 0 ? `The motors lift ${lift.toFixed(0)} g and it weighs ${weight}. It shoots upwards.` : `The motors lift ${lift.toFixed(0)} g and it weighs ${weight}. It stays on the ground.` : null
  const mix = missing ? `“${missing[1]}” isn’t right yet. ${missing[0] === 'roll' ? 'To lean right, the left side has to rise.' : missing[0] === 'pitch' ? 'To lean forwards, the back has to rise.' : 'Speed up the two propellers that spin anticlockwise. The body turns the other way.'}` : null
  const sensor = bench.off > 2 ? trust > .98 ? `The angle has drifted ${bench.bias.toFixed(0)}° from the truth. The gyro needs the accelerometer’s help.` : `The angle shakes by ${bench.shake.toFixed(1)}°. Trust the gyro more.` : null
  const base = mix ?? sensor
  const steps: Experiment[] = [
    {
      title: 'Lift your own weight',
      body: `The drone weighs ${weight} g, and each of its four motors can lift ${FULL} g at full power. To hover, the lift must equal the weight exactly.`,
      task: 'Set the throttle so that it hovers, within 4% of its weight.',
      hint: `Full power lifts ${4 * FULL} g. Divide the weight by that.`,
      error: height,
      success: 'Hovering at about a third of full power is healthy. The rest is there for steering and gusts.',
    },
    {
      title: 'Steer with four motors',
      body: 'A quadcopter has no rudder or flaps. It steers only by changing the speeds of its motors. Front left and back right spin clockwise, and the other two anticlockwise, so their twisting forces cancel.',
      task: 'For each movement, choose which motors speed up (+) and which slow down (−).',
      hint: 'Lean right: both left motors +. Lean forwards: both back motors +. Turn clockwise: the two anticlockwise propellers, front right and back left, +.',
      error: mix,
      success: 'In each row two go up and two go down, so the total lift stays the same. This table is the drone’s motor mix.',
    },
    {
      title: 'Know which way is up',
      body: 'The motors are off, and you rock the drone by hand to test its tilt sensor. At the moment it only uses the gyro, and the angle slides away. A drone that believes it’s level when it isn’t will fly into a wall.',
      task: 'Blend the two sensors so that the angle stays within 2° of the truth.',
      hint: '98% trust in the gyro works well.',
      error: base,
      success: 'This filter is one line of code, and it’s in thousands of hobby drones.',
    },
    {
      title: 'Take off crooked',
      body: 'Now the loop runs 200 times a second. The drone starts with a 15° lean. P pushes back in proportion to the lean. D resists the turning itself, like a shock absorber.',
      task: 'In still air, bring it level within 1 second, with less than 5° of wobble afterwards.',
      hint: 'P = 4 alone makes it swing until it flips over. Add D = 2.',
      error: base ?? (gust ? 'Turn off the gust for this step.' : flight.crashed ? 'It swings further each time and flips over. P has nothing to calm it down.' : flight.settles > 1 ? `It takes ${flight.settles.toFixed(1)} s to settle.` : flight.wobble >= 5 ? `It still wobbles by ${flight.wobble.toFixed(1)}°.` : null),
      success: 'A lean is harmless to a table. A drone falls sideways, so it has no friction to help it and D isn’t optional.',
    },
    {
      title: 'A windy day with a camera',
      body: 'You hang a 120 g camera under it, so it needs more throttle. And after 4 seconds, a gust hits one side.',
      task: 'Add the camera and the gust. Hover at the new weight and never lean more than 6.5°.',
      hint: '620 ÷ 1,400 is about 44%. Then raise P and D together, for example to 8 and 3.',
      error: !camera || !gust ? 'Turn on both the camera and the gust.' : height ?? base ?? (flight.crashed ? 'The gust flips it over.' : flight.worst > 6.5 ? `The gust pushes it to ${flight.worst.toFixed(1)}°.` : flight.wobble >= 5 ? `It wobbles by ${flight.wobble.toFixed(1)}° between gusts.` : null),
      success: 'Sensors, a filter, two gains and a mix table: that’s a flight controller. Every camera drone runs the same ideas.',
    },
  ]
  const flip = (id: 'roll' | 'pitch' | 'yaw', k: number) => change({ [id]: s[id].map((v, i) => i === k ? -v : v) })
  return <Lab id="drone-hover" steps={steps} reset={reset} hardware={<>
    <p>Don’t start by building a flying one. Build the balancing part first, where nothing can escape: a stick on a pivot with a motor and propeller at each end.</p>
    <ol>
      <li>Use small “coreless” motors with 55 mm soft propellers and MOSFETs, on one lithium cell. They sting but they don’t cut.</li>
      <li>Fix a 30 cm stick at its middle so that it can only tilt. Put an MPU-6050 in the centre.</li>
      <li>Run the loop on an ESP32 at 200 times a second: read, blend, work out P and D, set the two motors.</li>
      <li>Wear safety glasses and keep a hand on the switch. Start with P at 0 and raise it slowly.</li>
      <li>To fly, buy a kit with a ready-made flight controller running Betaflight or ArduPilot, and tune that.</li>
    </ol>
    <p>Before you fly outdoors, look up the rules. In Europe you usually have to register to fly any drone with a camera, even a light one. Keep away from people and airports.</p>
  </>}>
    <Plot x={[0, 10]} y={[-30, 30]} xTicks={[[0, '0'], [5, '5'], [10, '10 s']]} yTicks={[[-20, '−20'], [0, '0°'], [20, '20']]} label={flight.crashed ? 'The drone flips over.' : `The drone’s lean over 10 seconds. It reaches at most ${flight.worst.toFixed(1)} degrees${gust ? ' in the gust' : ''} and ends within ${flight.wobble.toFixed(1)} degrees of wobble.`}
      lines={[{ label: flight.crashed ? 'Lean: flips over' : 'Lean', color: flight.crashed ? '#ff8a7a' : '#50efc7', points: flight.points.filter((_, i) => i % 3 === 0 || flight.points.length < 600) }]}>
      {(sx, sy) => gust && <path d={`M${sx(4)} ${sy(-30)}V${sy(30)}`} stroke="#fbbe68" strokeWidth="2" strokeDasharray="5 5" />}
    </Plot>
    <div className="lab-controls">
      <Slide label="Throttle" value={throttle} min={10} max={80} unit="%" onChange={v => change({ throttle: v })} />
      <Pick label="Trust in the gyro" value={trust} options={[[.8, '80%'], [.95, '95%'], [.98, '98%'], [.995, '99.5%'], [1, '100%']]} onChange={v => change({ trust: v })} />
      <Slide label="P" value={p} min={0} max={12} step={1} text={String(p)} onChange={v => change({ p: v })} />
      <Slide label="D" value={d} min={0} max={6} step={.5} text={String(d)} onChange={v => change({ d: v })} />
      <Tick label="Gust at 4 s" checked={gust} onChange={v => change({ gust: v })} />
      <Tick label="Carry the camera" checked={camera} onChange={v => change({ camera: v })} />
    </div>
    <div className="table-scroll"><table className="truth-table lut mix-table"><caption>Motor mix</caption>
      <thead><tr><th>To</th>{MOTORS.map(m => <th key={m}>{m}</th>)}</tr></thead>
      <tbody>{AXES.map(([id, name]) => <tr key={id}><td>{name}</td>{MOTORS.map((m, k) => <td key={m}><button type="button" aria-pressed={s[id][k] > 0} aria-label={`${name}: ${m} ${s[id][k] > 0 ? 'speeds up' : 'slows down'}`} onClick={() => flip(id, k)}>{s[id][k] > 0 ? '+' : '−'}</button></td>)}</tr>)}</tbody>
    </table></div>
    <Metrics items={[['Lift', `${lift.toFixed(0)} g of ${weight} g`, height ? 'bad' : 'good'], ['Tilt sensor off by', `${bench.off.toFixed(1)}°`, sensor ? 'bad' : 'good'], ['Level after', flight.crashed ? 'never' : `${flight.settles.toFixed(1)} s`, flight.crashed || flight.settles > 1 ? 'bad' : 'good'], ['Furthest lean', flight.crashed ? 'flipped over' : `${flight.worst.toFixed(1)}°`]]} />
  </Lab>
}
