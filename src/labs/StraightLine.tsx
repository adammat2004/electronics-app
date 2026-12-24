import { useMemo } from 'react'
import Lab, { type Experiment } from './Lab'
import { useExperiment } from './useExperiment'
import { Metrics, Pick, Slide } from '../components/LessonKit'
import { drive } from '../sim/motion'

const INITIAL = { wheel: 60, p: 0, i: 0, ramp: 0, rug: false }
const GOAL = 2

export default function StraightLine() {
  const [s, change, reset] = useExperiment('straight-line', INITIAL)
  const { wheel, p, i, ramp, rug } = s
  // With the wrong wheel size in the code, the robot thinks each tick is shorter or longer than it is.
  const r = useMemo(() => drive({ p, i, goal: GOAL * 65 / wheel, ramp: ramp / 100, rug }), [wheel, p, i, ramp, rug])
  const side = Math.abs(r.side) * 100, over = (r.along - GOAL) * 100, wobbly = r.weave > 12
  const straight = side > 5 ? `It ends up ${side.toFixed(0)} cm to the ${r.side > 0 ? 'left' : 'right'}.` : null
  const calm = wobbly ? `Its nose swings ${r.weave.toFixed(0)}° from side to side. The correction is too strong for motors that need a moment to respond.` : null
  const stop = Math.abs(over) > 2.5 ? `It stops ${Math.abs(over).toFixed(0)} cm ${over > 0 ? 'past' : 'short of'} the mark.` : null
  const steps: Experiment[] = [
    {
      title: 'Watch it drift',
      body: 'Both motors get the same power, but the left one is 12% weaker. The robot should drive 2 metres straight ahead. Its encoders count 360 ticks per turn, and the code multiplies turns by the wheel’s size. Someone typed in 60 mm. The wheels say 65 on the side.',
      task: 'Enter the right wheel size. Then look at where the robot ends up without any correction.',
      hint: 'Set the wheel size to 65 mm and leave P at 0.',
      error: wheel !== 65 ? 'The code still has the wrong wheel size.' : p || i ? 'Leave the correction at 0 for now, to see the problem.' : rug ? 'Take the rug away for now.' : null,
      success: 'It measures distance well enough. But with one weak wheel, “the same power” means going in a circle.',
    },
    {
      title: 'Compare the wheels',
      body: 'If the left wheel has counted fewer ticks than the right, it has fallen behind. So give it a little more power and the other a little less. P sets how much for each tick of difference.',
      task: 'Raise P until the robot finishes within 5 cm of the line.',
      hint: 'Try P = 1.',
      error: rug ? 'Take the rug away for now.' : straight ?? calm,
      success: 'It never had to know that the motor was weak. It only looked at the result.',
    },
    {
      title: 'Too eager',
      body: 'If a little correction helps, a lot must be better? The motors take about a fifth of a second to respond. In the meantime the code keeps pushing.',
      task: 'Raise P until the robot weaves by more than 12°.',
      hint: 'Go to 5 or more.',
      error: !wobbly ? `It only weaves by ${r.weave.toFixed(0)}°. Keep going.` : null,
      success: 'You’ve seen this with the robot arm. Every feedback loop does it when it’s pushed harder than its delays allow.',
    },
    {
      title: 'Stop on the mark',
      body: 'At full speed the robot rolls on for several centimetres after the motors stop. Slowing down over the last stretch fixes that.',
      task: 'Bring P back down. Then slow down early enough to stop within 2.5 cm of the 2-metre mark.',
      hint: 'P = 1 or 2, and start slowing 40 cm before the end.',
      error: rug ? 'Take the rug away for now.' : wheel !== 65 ? 'Check the wheel size.' : calm ?? straight ?? stop,
      success: 'A gentle start and stop also keeps the wheels from slipping, and a slip is something encoders can’t see.',
    },
    {
      title: 'Cross the rug',
      body: 'A rug now lies under the left wheel’s path and takes a third of its speed. With only P, the robot ends up off to the side, because P needs a difference to work with. I adds up the difference over time and removes it completely.',
      task: 'Roll out the rug. Finish within 2 cm of the line and 2.5 cm of the mark, without weaving.',
      hint: 'Try P = 1 with I = 1, and slow down over 40 cm.',
      error: !rug ? 'Roll out the rug.' : wheel !== 65 ? 'Check the wheel size.' : calm ?? (side > 2 ? `It finishes ${side.toFixed(1)} cm off the line. ${i ? 'Adjust I.' : 'P alone can’t remove the last bit.'}` : stop),
      success: 'A weak motor and a rug, and it still arrives. Now you can build things on top, like turning exactly 90° or driving a square.',
    },
  ]
  const X = (m: number) => 40 + m * 215, Y = (m: number) => 120 - m * 215
  const path = r.points.map(([a, b], k) => `${k ? 'L' : 'M'}${X(a).toFixed(1)} ${Y(b).toFixed(1)}`).join('')
  return <Lab id="straight-line" steps={steps} reset={reset} hardware={<>
    <p>You need your rover chassis and motor driver, plus two gear motors with encoders. They have six wires each: two for the motor and four for the sensors.</p>
    <ol>
      <li>Connect each encoder’s supply, ground, A and B. On an Uno, use pins 2 and 3 for the two A signals, because only those have interrupts.</li>
      <li>Turn each wheel by hand and print the counts. Both must go up when the robot rolls forwards. If one doesn’t, swap its A and B.</li>
      <li>Mark a wheel, turn it exactly 10 times and divide the count by 10. That’s your real ticks per turn.</li>
      <li>Every 50 ms, find the difference between the two counts and adjust both PWM values, as in this project.</li>
      <li>Put a strip of tape on the floor and drive along it. Measure where it stops, then correct the wheel size in your code until it’s exact.</li>
    </ol>
  </>}>
    <svg className="lab-diagram" viewBox="0 0 560 240" role="img" aria-label={`The robot’s path from above. It ends ${side.toFixed(1)} centimetres from the line, after ${(r.along * 100).toFixed(0)} centimetres.`}>
      {rug && <rect x={X(.8)} y={Y(.09)} width={.6 * 215} height="16" fill="#e9c46a" stroke="#a9822b" />}
      <path d={`M${X(0)} ${Y(0)}H${X(GOAL)}`} stroke="#8b93a6" strokeWidth="2" strokeDasharray="8 7" />
      <path d={`M${X(GOAL)} ${Y(.22)}V${Y(-.22)}`} stroke="#22283a" strokeWidth="3" /><text x={X(GOAL)} y={Y(-.32)} textAnchor="middle">2 m</text>
      <path d={path} fill="none" stroke="#0b37c4" strokeWidth="3" />
      <g transform={`translate(${X(r.along)} ${Y(r.side)}) rotate(${-r.heading})`}><rect x="-17" y="-13" width="34" height="26" rx="4" fill="#0b37c4" /><path d="M-10 -17h18M-10 17h18" stroke="#22283a" strokeWidth="6" /><path d="M6 -6l8 6l-8 6z" fill="#ffd23e" /></g>
      <text x={X(0)} y={Y(-.32)} textAnchor="middle">start</text>
    </svg>
    <div className="lab-controls">
      <Pick label="Wheel size in the code" value={wheel} options={[[60, '60 mm'], [65, '65 mm'], [70, '70 mm']]} onChange={v => change({ wheel: v })} />
      <Slide label="P" value={p} min={0} max={10} step={.5} text={String(p)} onChange={v => change({ p: v })} />
      <Slide label="I" value={i} min={0} max={5} step={.5} text={String(i)} onChange={v => change({ i: v })} />
      <Slide label="Slow down over the last" value={ramp} min={0} max={80} step={10} unit="cm" onChange={v => change({ ramp: v })} />
      <Pick label="Floor" value={rug ? 1 : 0} options={[[0, 'Smooth'], [1, 'With a rug']]} onChange={v => change({ rug: !!v })} />
    </div>
    <Metrics items={[['Off the line', `${side.toFixed(1)} cm`, side <= 5 ? 'good' : 'bad'], ['Distance covered', `${(r.along * 100).toFixed(1)} cm`, Math.abs(over) <= 2.5 ? 'good' : 'bad'], ['Weaving', `${r.weave.toFixed(0)}°`, wobbly ? 'bad' : 'good'], ['Time', `${r.seconds.toFixed(1)} s`]]} />
  </Lab>
}
