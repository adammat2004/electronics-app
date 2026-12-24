import { useEffect, useMemo, useState } from 'react'
import { Play } from 'lucide-react'
import Lab, { type Experiment } from './Lab'
import { useExperiment } from './useExperiment'
import { Metrics, Slide } from '../components/LessonKit'
import Plot from '../components/Plot'
import { simulateArm, type Gains } from '../sim/pid'

const INITIAL: Gains & { load: boolean } = { p: 5, i: 0, d: 0, load: false }
const TARGET = 90

export default function SteadyArm() {
  const [s, change, reset] = useExperiment('steady-arm', INITIAL)
  const { p, i, d, load } = s
  const seconds = load ? 6 : 4
  const m = useMemo(() => simulateArm({ p, i, d }, { target: TARGET, seconds, loadAt: load ? 3 : undefined }), [p, i, d, load, seconds])
  const [run, setRun] = useState(0)
  const [t, setT] = useState(seconds)
  // Replay the movement whenever a setting changes or Play is pressed.
  useEffect(() => {
    let frame = 0
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    const start = performance.now()
    const tick = (now: number) => {
      // A frame's time can be slightly before `start`.
      const at = still ? seconds : Math.max(0, Math.min(seconds, (now - start) / 1000))
      setT(at)
      if (at < seconds) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [m, seconds, run])
  const angle = m.points[Math.min(m.points.length - 1, Math.round(t / .01))].angle
  const steady = m.swing < 2
  const gap = Math.abs(m.error)
  const steps: Experiment[] = [
    {
      title: 'Push towards the target',
      body: 'The arm should stop level, at 90°. The controller measures the error, which is how far it is from the target, and pushes in proportion. P sets how hard it pushes for each degree of error.',
      task: 'Raise P until the arm holds itself above 60°. Leave I and D at zero.',
      hint: 'Try P between 15 and 25.',
      error: i || d ? 'Set I and D to zero to see what P does alone.' : m.final <= 60 ? `It sags to ${m.final.toFixed(0)}°. Push harder.` : null,
      success: `It holds, but at ${m.final.toFixed(0)}° instead of 90°. With no error there would be no push, and the arm would fall. P alone always stops short.`,
    },
    {
      title: 'More isn’t better',
      body: 'It looks as if a bigger P would close the gap. Try it, and watch the start of the movement.',
      task: 'Raise P to 40 or more, still with I and D at zero.',
      hint: 'Drag P to the right and look at the overshoot.',
      error: i || d ? 'Keep I and D at zero for this test.' : p < 40 ? 'Raise P to at least 40.' : null,
      success: `The arm still sags by ${gap.toFixed(0)}°, and now it flies ${m.overshoot.toFixed(0)}% past the target and bounces. On a robot that could break something.`,
    },
    {
      title: 'Add a brake',
      body: 'D looks at how fast the arm is moving and pushes against it, so it slows down before it arrives. It works like the damper on a door.',
      task: 'Set P to 20 and add D until the overshoot is below 5%.',
      hint: 'D between 2 and 4 is enough.',
      error: i ? 'Keep I at zero for now.' : p !== 20 ? 'Set P to 20.' : !d ? 'Add some D.' : m.overshoot >= 5 ? `The overshoot is ${m.overshoot.toFixed(0)}%. Add more D.` : null,
      success: 'Smooth, with no bounce. It still sags by about 23°, because D does nothing once the arm has stopped.',
    },
    {
      title: 'Close the gap',
      body: 'I adds up the error over time. A small error that lasts keeps building more push, until it’s gone. Too much I builds up too fast and swings past the target.',
      task: 'Add I until the arm settles within 1° of 90°, with less than 10% overshoot.',
      hint: 'Try P 20, I 40 and D 3.',
      error: !i ? 'Add some I.' : gap > 1 || !steady ? `It ends ${gap.toFixed(1)}° away. ${steady ? 'Add more I.' : 'It hasn’t settled. Add D or lower I.'}` : m.overshoot >= 10 ? `It reaches the target but overshoots by ${m.overshoot.toFixed(0)}%. Use less I or more D.` : null,
      success: 'On target. The stored-up I now supplies all of the push that holds the arm against gravity, even with no error.',
    },
    {
      title: 'Hang a weight on it',
      body: 'A good controller copes with surprises. After 3 seconds someone hangs a weight on the arm that makes it 50% heavier.',
      task: 'Turn on the extra weight. The arm must return to within 1° of the target, with less than 10% overshoot at the start.',
      hint: 'If it recovers too slowly, raise I. If it bounces, raise D.',
      error: !load ? 'Tick Add a weight after 3 seconds.' : !steady || gap > 1 ? `It ends ${gap.toFixed(1)}° away. ${steady ? 'Raise I so it recovers faster.' : 'It’s still swinging. Raise D.'}` : m.overshoot >= 10 ? `The first move overshoots by ${m.overshoot.toFixed(0)}%.` : null,
      success: 'It dips, then lifts itself back. Drones, 3D printer heaters and cruise control all use this same loop.',
    },
  ]
  return <Lab id="steady-arm" steps={steps} reset={reset} hardware={<>
    <p>A normal hobby servo already has a controller like this inside. To build your own you need a motor and a way to measure the angle.</p>
    <ol>
      <li>Parts: an Arduino, a TB6612 motor driver, a small 6 V geared motor, a 10 kΩ potentiometer, a light 25 cm arm and a 6 V battery pack.</li>
      <li>Fix the arm to the motor shaft and turn the potentiometer with the same shaft. Its middle leg goes to A0.</li>
      <li>Every 10 ms, read the angle and work out: <code>push = P * error + I * sum + D * (error - lastError) / 0.01;</code></li>
      <li>Limit push to −255 to 255. Its sign sets the direction pins and its size goes to analogWrite(). Stop adding to the sum while push is at its limit.</li>
      <li>Start with small numbers and keep your hands clear. Hold the battery lead so that you can unplug it if the arm goes the wrong way. Swap the motor’s two wires if it does.</li>
    </ol>
    <p>Your numbers won’t match the simulator’s, because your motor and arm are different. The order of tuning is the same: P, then D, then I.</p>
  </>}>
    <div className="arm-view">
      <svg className="lab-diagram wide-text" viewBox="0 0 300 260" role="img" aria-label={`The arm ends at ${m.final.toFixed(0)} degrees. The target is 90.`}>
        <path d="M110 120H270" stroke="#0b37c4" strokeWidth="2.5" strokeDasharray="7 6" /><text x="268" y="110" textAnchor="end" className="small" style={{ fill: '#082b9c' }}>Target 90°</text>
        <rect x="82" y="116" width="56" height="130" rx="8" fill="#3c465e" />
        <g transform={`rotate(${-angle} 110 120)`}>
          <rect x="101" y="112" width="18" height="128" rx="9" fill="#0f8f84" />
          <circle cx="110" cy="232" r="17" fill="#f08a24" stroke="#b45309" strokeWidth="2.5" />
          {load && t >= 3 && <rect x="94" y="240" width="32" height="16" rx="3" fill="#343d61" />}
        </g>
        <circle cx="110" cy="120" r="19" fill="#23263d" /><circle cx="110" cy="120" r="6" fill="#d5dade" />
        <text x="14" y="28">{angle.toFixed(0)}°</text>
      </svg>
      <Plot x={[0, seconds]} y={[0, 140]} xTicks={Array.from({ length: seconds / (load ? 2 : 1) + 1 }, (_, k) => { const v = k * (load ? 2 : 1); return [v, v === seconds ? `${v} s` : `${v}`] as const })} yTicks={[[0, '0°'], [45, '45°'], [90, '90°'], [135, '135°']]}
        label={`Angle over time. Overshoot ${m.overshoot.toFixed(0)}%. It ends at ${m.final.toFixed(1)} degrees.`}
        lines={[{ label: 'Target', color: '#7fa0ff', dash: true, points: [[0, TARGET], [seconds, TARGET]] }, { label: 'Arm angle', color: '#50efc7', points: m.points.map(q => [q.t, q.angle]) }]}>
        {(sx) => <path d={`M${sx(t)} 14V200`} stroke="#fbbe68" strokeWidth="2" />}
      </Plot>
    </div>
    <div className="lab-controls">
      <Slide label="P" value={p} min={0} max={60} unit="" onChange={v => change({ p: v })} />
      <Slide label="I" value={i} min={0} max={100} step={5} unit="" onChange={v => change({ i: v })} />
      <Slide label="D" value={d} min={0} max={8} step={.5} unit="" onChange={v => change({ d: v })} />
      <label className="inline"><input type="checkbox" checked={load} onChange={e => change({ load: e.target.checked })} />Add a weight after 3 seconds</label>
      <button type="button" className="btn btn-secondary" onClick={() => setRun(run + 1)}><Play size={16} />Play again</button>
    </div>
    <Metrics items={[
      ['Overshoot', `${m.overshoot.toFixed(0)}%`, m.overshoot < 10 ? 'good' : 'bad'],
      ['Final error', `${m.error.toFixed(1)}°`.replace('-', '−'), gap <= 1 ? 'good' : undefined],
      ['Ends', steady ? 'Steady' : 'Moving', steady ? 'good' : 'bad'],
    ]} />
    <p className="lab-note">A 200 g weight on a 25 cm arm, with a strong motor. P, I and D are in thousandths of a newton metre per degree.</p>
  </Lab>
}
