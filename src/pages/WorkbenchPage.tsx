import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import Workbench from '../components/Workbench'
import { BUILD_CHALLENGES } from '../content/builds'
import { EXAMPLES } from '../content/experiments'
import { projectById } from '../content/path'
import { useProgress } from '../state/progress'

export default function WorkbenchPage() {
  const [params, setParams] = useSearchParams()
  const [, update] = useProgress()
  const [high, setHigh] = useState<Record<number, boolean>>({})
  const [angle, setAngle] = useState(90)
  const [valid, setValid] = useState(false)
  const which = params.get('circuit')
  const challenge = BUILD_CHALLENGES.find(c => c.id === which)
  const example = EXAMPLES.find(e => e.id === which)
  const key = challenge?.id ?? example?.id ?? 'free'
  const project = projectById(key.replace(/^build-/, ''))
  const pins = challenge ? [...new Set(Object.values(challenge.parts)
    .map(p => p.pin).concat(challenge.motorPin).filter((pin): pin is number => pin !== undefined))].sort((a,b) => b-a) : []

  return <div className="page wide workbench-page">
    <div className="stack">
      <h1>Workbench</h1>
      <p className="lead">Design a circuit from scratch, measure an example or practise a wiring challenge. Each board saves separately in this browser.</p>
    </div>

    <div className="card stack">
      <div className="workbench-options">
        <label>Circuit
          <select value={key} onChange={e => {
            const id = e.target.value
            setParams(id === 'free' ? {} : { circuit: id }, { replace: true })
            setHigh({})
            setAngle(90)
            setValid(false)
          }}>
            <option value="free">Free build</option>
            <optgroup label="Meter experiments">{EXAMPLES.map(e => <option key={e.id} value={e.id}>{e.title}</option>)}</optgroup>
            <optgroup label="Wiring challenges">{BUILD_CHALLENGES.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}</optgroup>
          </select>
        </label>
        {pins.map(pin => <button key={pin} className="btn btn-ghost" aria-pressed={!!high[pin]} onClick={() => setHigh({ ...high, [pin]: !high[pin] })}>Pin {pin} · {high[pin] ? 'HIGH' : 'LOW'}</button>)}
        {challenge?.servoPin !== undefined && <label>Servo angle<input type="range" min={0} max={180} value={angle} onChange={e => setAngle(Number(e.target.value))} />{angle}°</label>}
        {project && <Link className="text-link" to={project.href} onClick={() => update(s => ({
          ...s, mode: 'sim', useOwnCircuit: { ...s.useOwnCircuit, [project.id]: valid },
        }))}>{valid ? 'Use in project' : 'Open project'} <ArrowRight size={16} /></Link>}
      </div>
      <p className="bench-intro">{challenge?.brief ?? example?.brief ??
        <>Choose parts and tap holes to place them. Use the DC meter to test resistors, LEDs and switches, or start with <Link to="/workbench?circuit=divider">a voltage divider</Link>.</>}</p>
      <Workbench key={key} storageKey={`spark-lab-build-v1:${key}`} challenge={challenge} example={example?.parts}
        brightness={pin => high[pin] ? 1 : 0} servoAngles={() => angle} onCheck={r => setValid(!!r?.ok)}
        doneNote={pins.length ? `Switch pin ${pins[0]} between LOW and HIGH to test the output.` : project ? 'Open the project to run its code.' : undefined} />
    </div>
  </div>
}
