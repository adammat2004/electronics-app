import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { CheckCircle2, ChevronDown, Copy, Lightbulb, Play, RotateCcw, Square, ZoomIn, ZoomOut } from 'lucide-react'
import { PROJECTS, type AnalogControl, type Project } from '../content/projects'
import { projectById, projectProgress } from '../content/path'
import { TASKS } from '../content/tasks'
import { useProjectProgress } from '../state/progress'
import { useSimulation } from '../sim/useSimulation'
import { mark, type HardwareTest, type Marking } from '../sim/marker'
import { remainingTask } from '../sim/observe'
import { useBuzzer } from '../sim/useBuzzer'
import { describeLightLevel, echoMicros, tmp36Volts, lightReading, potReading, tmp36Reading } from '../sim/analog'
import type { CheckResult } from '../sim/build'
import type { Look } from '../components/AnalogCircuits'
import { ConceptLinks, ProjectBar, SectionLinks, StepActions, StepNav } from '../components/ProjectGuide'
import PiBrowser from '../components/PiBrowser'
import NextUp from '../components/NextUp'
import CodeEditor from '../components/CodeEditor'
import CodeVerdict from '../components/CodeVerdict'
import BlinkTutor from '../components/BlinkTutor'
import { MotorWiring } from '../components/MotorCircuits'
import Workbench from '../components/Workbench'
import SerialMonitor from '../components/SerialMonitor'
import '../components/coding.css'

export default function ProjectRoute() {
  const { id } = useParams()
  const project = PROJECTS.find(x => x.id === id)
  if (!project) {
    return (
      <div className="page narrow">
        <h1>Project not found</h1>
        <Link to="/projects">See all projects</Link>
      </div>
    )
  }
  return <ProjectPage key={project.id} project={project} />
}

function ProjectPage({ project }: { project: Project }) {
  const { id, steps, parts, Circuit, build } = project
  const meta = projectById(id)!
  const [p, update] = useProjectProgress(id)
  const { step, done } = projectProgress(meta, p)
  const sim = p.mode === 'sim'
  const cur = steps[step]
  const tasks = TASKS[id]
  const st = tasks[step]
  const task = st.task
  // Every challenge keeps its own code. The other steps share the project's program.
  const own = (i: number) => {
    const t = tasks[i].task
    return t.kind === 'code' && !!t.own
  }
  const codeKey = own(step) ? `${id}:${step}` : id
  const starter = (task.kind === 'code' && task.starter) || project.sketch
  const code = p.sketches[codeKey] ?? starter
  // A project finished before it had challenges stays finished, with the challenges still open.
  const passed = steps.map((_, i) => !!p.passed[id]?.[i] || (done && !own(i)))
  const isPassed = passed[step]
  const last = step === steps.length - 1
  const [checked, setChecked] = useState<Record<string, boolean>>({})
  const [copyStatus, setCopyStatus] = useState('Copy')
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null)
  const [marking, setMarking] = useState<Marking | null>(null)
  const [checking, setChecking] = useState(false)
  /** Goes up whenever a check in progress no longer matters. */
  const attempt = useRef(0)
  const [hints, setHints] = useState(0)
  const [picked, setPicked] = useState<number | null>(null)
  const [solution, setSolution] = useState(false)
  const [zoom, setZoom] = useState(false)
  const [editBoard, setEditBoard] = useState(task.kind === 'build')
  const [buildResult, setBuildResult] = useState<CheckResult | null>(null)
  const diy = sim && !!build && (p.useOwnCircuit?.[id] ?? task.kind === 'build')
  const editing = diy && editBoard
  const guide = useRef<HTMLElement>(null)
  const board = useRef<HTMLElement>(null)
  const editor = useRef<HTMLElement>(null)
  const {
    pressed, setPressed, running, finished, pins, line, warning, runError, look, setLook, lcd, oled, rover,
    serial, setSerial, python, parsed, serving, run, stop, requestPage, brightness, pinSummary, measurements,
  } = useSimulation(project, code, sim)
  const motor = id === 'servo-dial' || id === 'fan'
  const usesSerial = /Serial\s*\./.test(code) || python
  const { soundOn, toggleSound } = useBuzzer(project.sound, pins, sim && running)
  const forgetCheck = () => {
    attempt.current++
    setChecking(false)
    setMarking(null)
  }
  const halt = () => {
    if (checking) forgetCheck()
    stop()
  }
  const chooseCircuit = (own: boolean, edit = own) => {
    stop()
    forgetCheck()
    setEditBoard(edit)
    setFeedback(null)
    setZoom(false)
    update(s => ({ ...s, useOwnCircuit: { ...s.useOwnCircuit, [id]: own } }))
  }
  const goTo = (i: number) => {
    stop()
    forgetCheck()
    const wire = tasks[i].task.kind === 'build'
    update(s => ({
      ...s, projectStep: { ...s.projectStep, [id]: i },
      useOwnCircuit: wire && sim ? { ...s.useOwnCircuit, [id]: true } : s.useOwnCircuit,
    }))
    setEditBoard(wire)
    setZoom(false)
    setPicked(null)
    setFeedback(null)
    setHints(0)
    setSolution(false)
    guide.current?.scrollTo(0, 0)
    board.current?.scrollTo(0, 0)
    editor.current?.scrollTo(0, 0)
    window.scrollTo(0, 0)
  }
  const finish = () => update(s => ({ ...s, done: { ...s.done, [id]: true } }))
  const pass = useCallback((text: string) => {
    update(s => ({ ...s, passed: { ...s.passed, [id]: { ...s.passed[id], [step]: true } } }))
    setFeedback({ ok: true, text })
  }, [id, step, update])
  const fail = (text: string) => setFeedback({ ok: false, text })
  const setCode = (value: string) => {
    stop()
    forgetCheck()
    setFeedback(null)
    setSolution(false)
    update(s => ({ ...s, sketches: { ...s.sketches, [codeKey]: value } }))
  }
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopyStatus('Copied')
    } catch {
      setCopyStatus('Select text to copy')
    }
    setTimeout(() => setCopyStatus('Copy'), 1800)
  }
  const blocked = diy && !buildResult?.ok
  /** Run the code through the step's checks, quicker than real time. */
  const markCode = async (tests: HardwareTest[]) => {
    forgetCheck()
    const mine = attempt.current
    setChecking(true)
    // Long enough to see the program start before the verdict arrives.
    await new Promise(r => setTimeout(r, 700))
    if (attempt.current !== mine) return
    const result = await mark(project, code, tests)
    if (attempt.current !== mine) return
    setChecking(false)
    setMarking(result)
    if (result.ok) update(s => ({ ...s, passed: { ...s.passed, [id]: { ...s.passed[id], [step]: true } } }))
  }
  const tryRun = () => {
    if (blocked) {
      setEditBoard(true)
      return fail(buildResult?.messages[0] ?? 'Finish your circuit before running the code.')
    }
    if (!parsed.ok) return fail(`Check line ${parsed.error.line}. ${parsed.error.message}`)
    setEditBoard(false)
    setFeedback(null)
    run()
    if (task.kind === 'code') void markCode(task.tests)
  }
  const pending = task.kind === 'run' ? remainingTask(id, measurements) : null
  const autoPass = sim && (running || finished) && !runError && !isPassed && !blocked && !pending && task.kind === 'run'
  const success = 'The circuit responded as expected.'
  useEffect(() => {
    if (!autoPass) return
    const t = setTimeout(() => pass(success), 350)
    return () => clearTimeout(t)
  }, [autoPass, pass, success])

  const check = () => {
    if (task.kind === 'quiz') {
      if (picked === null) return fail('Pick an answer first.')
      return picked === task.answer ? pass(task.why) : fail('Try again. Look for the clue in the step above.')
    }
    if (task.kind === 'build') {
      if (!sim) return pass('Wiring checked. Keep power off until you’re ready to test.')
      if (!diy) return chooseCircuit(true)
      if (buildResult?.ok) return pass('Your circuit is connected correctly. You can now run your code on this build.')
      return fail(buildResult?.messages[0] ?? 'Finish wiring the circuit, then check it again.')
    }
    if (task.kind === 'code') {
      if (sim) return tryRun()
      setFeedback(null)
      return void markCode(task.tests)
    }
    if (!parsed.ok) return fail(`Check line ${parsed.error.line}. ${parsed.error.message}`)
    if (!sim) return pass('Hardware test recorded.')
    if (!running && !finished) return tryRun()
    if (pending) return fail(pending)
    pass(success)
  }

  const checkLabel = task.kind === 'quiz' ? 'Check answer'
    : task.kind === 'code' ? checking ? 'Checking…' : sim ? 'Run & check' : 'Check code'
    : !sim ? 'I’ve done it'
      : task.kind === 'build' ? diy ? 'Check wiring' : 'Start wiring'
        : running ? 'Check result' : 'Run & check'
  const tip = sim ? cur.tip : cur.buildTip ?? cur.tip
  const instructions = sim ? own(step) ? [...st.instructions, 'Press Run to check it.'] : st.instructions : task.kind === 'code'
    ? [...st.instructions.filter(x => !/^(Press Run|Run it)/.test(x)), python ? 'Test the edited script on your Pi.' : 'Upload your edited sketch and check the result.']
    : [task.kind === 'build' ? 'Compare every connection with the wiring diagram.' : 'Check the result on your board.']
  const help = sim || task.kind === 'code' ? st.hints ?? [] : []

  const runButton = sim && (running ?
    <button className="btn btn-ghost run-btn" onClick={halt}><Square size={13} fill="currentColor" />Stop</button> :
    <button className="btn btn-primary run-btn" onClick={tryRun}><Play size={14} fill="currentColor" />Run</button>)

  return (
    <div className="ide">
      <ProjectBar project={meta}>{runButton}</ProjectBar>
      <SectionLinks sections={editing ? [['Lesson', guide], ['Circuit', board]] : [['Lesson', guide], ['Circuit', board], ['Code', editor]]}>
        {runButton}
      </SectionLinks>
      <div className={`ide-body${editing ? ' building' : ''}`}>
        <aside className="ide-steps" ref={guide} tabIndex={-1} aria-label="Project steps">
          <StepNav titles={steps.map(s => s.title)} {...{ step, passed, goTo }} />
          <article className="step-card stack" key={step}>
            <h2>{cur.title}</h2>
            <p>{!sim && cur.buildBody ? cur.buildBody : cur.body}</p>
            {tip && <details className="step-tip"><summary><Lightbulb size={16} />Tip<ChevronDown size={16} /></summary><p>{tip}</p></details>}
            {task.kind === 'quiz' ? (
              <fieldset className="quiz">
                <legend>{task.q}</legend>
                {task.options.map((o, i) => {
                  const chosen = isPassed ? i === task.answer : picked === i
                  return <button key={o} type="button" aria-pressed={chosen} disabled={isPassed} className={isPassed && chosen ? 'right' : undefined}
                    onClick={() => { setPicked(i); setFeedback(null) }}>
                    <span className="radio" aria-hidden="true" />{o}
                  </button>
                })}
              </fieldset>
            ) : (
              <div className={`task${isPassed ? ' passed' : ''}`}>
                <h3>{isPassed ? <><CheckCircle2 size={17} /> Task complete</> : 'Your task'}</h3>
                <ol className="task-list">
                  {instructions.map((x, i) => (
                    <li key={i}><span className="tick" aria-hidden="true">{isPassed ? '✓' : i + 1}</span><span>{x}</span></li>
                  ))}
                </ol>
                {!isPassed && hints > 0 && <div className="hint-box">
                  {help.slice(0, hints).map(h => <p key={h}>{h}</p>)}
                </div>}
                {!isPassed && hints < help.length && <button className="hint-button" onClick={() => setHints(h => h + 1)}><Lightbulb size={16} />{hints ? 'Another hint' : 'Get a hint'}</button>}
                {!isPassed && st.solution && <>
                  <button className="hint-button" aria-expanded={solution} onClick={() => setSolution(!solution)}>{solution ? 'Hide solution' : 'Show solution'}</button>
                  {solution && <><pre className="code-snippet" tabIndex={0}>{st.solution}</pre>
                    <button className="btn btn-ghost" onClick={() => setCode(st.solution!)}>Replace my code</button></>}
                </>}
              </div>
            )}
            {marking ? <CodeVerdict marking={marking} well={sim ? 'Try it out in the simulator too.' : 'Now test it on your board.'} />
              : checking ? <p className="step-status" role="status">Checking your code…</p>
              : feedback ? <p className={`feedback ${feedback.ok ? 'good' : 'bad'}`} role="status">{feedback.text}</p>
              : isPassed && task.kind === 'quiz' ? <p className="feedback good">{task.why}</p>
              : !isPassed && running && task.kind === 'run' && <p className="step-status" role="status">{pending}</p>}
            <StepActions {...{ step, passed, goTo, finish, done }}>
              <button type="button" className="btn btn-primary" onClick={check} disabled={checking}>{checkLabel}</button>
            </StepActions>
          </article>
          {done && last && isPassed ? <><p className="feedback good" role="status">Project complete.</p><NextUp after={id} /></> : <ConceptLinks project={meta} />}
        </aside>

        <section className="ide-centre" ref={board} tabIndex={-1} aria-label="Circuit">
          <div className="stage-toolbar">
            <span className={`stage-state${running ? ' on' : ''}`}><i />{!sim ? 'Wiring diagram' : editing ? 'Workbench' : running ? 'Running' : 'Ready'}</span>
            {build && sim && <div role="group" aria-label="Choose circuit" className="segmented small">
              <button type="button" aria-pressed={!diy} onClick={() => chooseCircuit(false)}>Ready-made</button>
              <button type="button" aria-pressed={diy} onClick={() => chooseCircuit(true)}>{diy ? 'Edit circuit' : 'Build it yourself'}</button>
            </div>}
            {editing ? <button className="btn btn-ghost btn-tiny" onClick={() => chooseCircuit(!!buildResult?.ok, false)}>{buildResult?.ok ? 'Use my circuit' : 'Back to code'}</button> :
              <button className="zoom-btn" aria-label={zoom ? 'Zoom out' : 'Zoom in'} aria-pressed={zoom} onClick={() => setZoom(!zoom)}>{zoom ? <ZoomOut size={18} /> : <ZoomIn size={18} />}</button>}
          </div>
          {motor && sim && <p className="sim-note">The simulator uses a shared 5 V rail. Use <strong>Build for real</strong> for separate motor power and physical wiring.</p>}
          <div className={`ide-stage${editing ? ' diy' : ''}`}>
            <div className={`stage-window${zoom && !editing ? ' zoomed' : ''}`}>
              {!sim && motor ? <MotorWiring fan={id === 'fan'} /> : diy && build ? (
                <Workbench storageKey={`spark-lab-build-v1:${build.id}`} challenge={build} onCheck={setBuildResult}
                  readOnly={!editing} onValidate={task.kind === 'build' && !isPassed ? check : undefined}
                  look={look} lcd={running ? lcd : null} oled={running ? oled : null} servoAngles={pin => running ? pins[pin]?.servo : undefined}
                  brightness={brightness} doneNote={task.kind === 'build' && !isPassed ? 'Choose Check my circuit to finish the step.' : 'Use your circuit to test the code.'}
                  pressed={pressed} onPress={setPressed} />
              ) : (
                <div className="stage-art">
                  <Circuit brightness={brightness} pressed={sim && pressed} onPress={sim ? setPressed : undefined} look={look} pins={sim && running ? pins : undefined} lcd={sim && running ? lcd : null} serving={sim && serving} oled={sim && running ? oled : null} rover={rover} />
                </div>
              )}
            </div>
            {sim && running && pinSummary && <span className="pin-reading">{pinSummary}</span>}
            {!editing && id === 'blink-led' && <BlinkTutor step={step} />}
          </div>
          {sim && !editing && (project.analog || project.env || project.web || project.buttonPin !== undefined || project.sound !== undefined || project.motionPin !== undefined || (project.sonar && !project.rover)) && (
            <div className="ide-controls">
              {project.sound !== undefined && (
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, fontWeight: 600 }}>
                  <input type="checkbox" checked={soundOn} onChange={toggleSound} /> Play the buzzer through my speakers
                </label>
              )}
              {project.analog?.map((c) => <SensorSlider key={c.pin} esp32={project.board === 'esp32'} control={c} look={look} setLook={setLook} />)}
              {project.sonar && !project.rover && <DistanceSlider look={look} setLook={setLook} />}
              {project.motionPin !== undefined && <label className="motion-toggle"><input type="checkbox" checked={look.motion} onChange={e => setLook({ ...look, motion: e.target.checked })} /> Someone is walking past</label>}
              {project.env && <EnvSliders look={look} setLook={setLook} />}
              {project.web && <PiBrowser serving={serving} request={requestPage} host={project.host} />}
              {project.buttonPin !== undefined && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    aria-pressed={pressed}
                    onPointerDown={() => setPressed(true)}
                    onPointerUp={() => setPressed(false)}
                    onPointerCancel={() => setPressed(false)}
                    onBlur={() => setPressed(false)}
                    onPointerLeave={() => setPressed(false)}
                    onKeyDown={(e) => {
                      if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
                        e.preventDefault()
                        setPressed(true)
                      }
                    }}
                    onKeyUp={() => setPressed(false)}
                    style={{ touchAction: 'none', userSelect: 'none' }}
                  >
                    {pressed ? 'Holding the button…' : 'Hold to press the button'}
                  </button>
                  <span className="muted" style={{ fontSize: 14 }}>Or click and hold the button in the picture.</span>
                </div>
              )}
            </div>
          )}

          {sim && !editing && usesSerial && <div className="ide-serial"><SerialMonitor text={serial} onClear={() => setSerial('')} running={running} title={python ? 'Terminal' : undefined} /></div>}

          {!sim && (
            <div className="ide-controls row" style={{ gap: 16 }}>
              <p className="hardware-warning">Disconnect all power before changing the wiring. Check the pin labels and polarity before reconnecting.</p>
              {id === 'weather' && <p className="hardware-warning">Use a <a href="https://learn.adafruit.com/adafruit-bme280-humidity-barometric-pressure-temperature-sensor-breakout/pinouts" target="_blank" rel="noreferrer">5 V compatible BME280 breakout</a> with level shifting on SDA and SCL. A bare 3.3 V sensor can be damaged on this 5 V bus. Check whether your board uses 0x76 or 0x77.</p>}
              {project.hardwareNote && <p className="hardware-warning">{project.hardwareNote}</p>}
              <fieldset className="card stack" style={{ flex: '1 1 260px', padding: 18, gap: 8, margin: 0 }}>
                <legend className="sr-only">Parts checklist</legend>
                <span className="label" aria-hidden="true">Parts checklist</span>
                {parts.map((part) => (
                  <label key={part} style={{ display: 'flex', gap: 10, alignItems: 'center', fontSize: 15, minHeight: 32 }}>
                    <input type="checkbox" checked={!!checked[part]} onChange={(e) => setChecked({ ...checked, [part]: e.target.checked })} /> {part}
                  </label>
                ))}
              </fieldset>
              <div className="card stack" style={{ flex: '1 1 260px', padding: 18, gap: 8 }}>
                <span className="label">{python ? 'Run it on your Pi' : 'Upload to your board'}</span>
                <ol style={{ margin: 0, paddingLeft: 20, fontSize: 15, lineHeight: 1.7 }}>
                  {python ? (
                    <>
                      <li>On the Pi, open Thonny (or a text editor) and paste the code.</li>
                      <li>Save it as {project.fileName} and press Run, or type python3 {project.fileName} in a terminal.</li>
                      <li>Press Stop in Thonny, or Ctrl+C in the terminal, to end it.</li>
                    </>
                  ) : (
                    <>
                      <li>Plug the {project.board ? 'ESP32' : 'Arduino'} into your laptop by USB.</li>
                      <li>{project.board ? 'Install “esp32 by Espressif” in the Boards Manager, then choose your ESP32 board and its port.' : 'Choose Arduino Uno and the USB port in the Arduino IDE.'}</li>
                      <li>Copy the sketch, paste it in and click Upload.</li>
                    </>
                  )}
                </ol>
              </div>
            </div>
          )}
        </section>

        {!editing && <section className="ide-code" aria-label="Code editor" ref={editor} tabIndex={-1}>
          <CodeEditor
            fileName={project.fileName}
            value={code}
            onChange={setCode}
            activeLine={sim && running ? line : null}
            error={parsed.ok ? runError : parsed.error}
            warning={sim ? warning : null}
            actions={<span className="editor-actions">
              {code !== starter && <button type="button" onClick={() => setCode(starter)}><RotateCcw size={14} />Reset</button>}
              <button type="button" onClick={copy}><Copy size={14} />{copyStatus}</button>
            </span>}
          />
        </section>}
        <div className="mobile-related"><ConceptLinks project={meta} /></div>
      </div>
    </div>
  )
}

function DistanceSlider({ look, setLook }: { look: Look; setLook: (v: Look) => void }) {
  return (
    <div className="sensor">
      <label htmlFor="sensor-distance">Distance to the car</label>
      <input id="sensor-distance" type="range" min={3} max={150} value={look.distance} onChange={(e) => setLook({ ...look, distance: Number(e.target.value) })} aria-valuetext={`${look.distance} centimetres`} />
      <output htmlFor="sensor-distance">{look.distance} cm · echo ≈ {Math.round(echoMicros(look.distance))} µs</output>
    </div>
  )
}

function SensorSlider({ control, look, setLook, esp32 }: { control: AnalogControl; look: Look; esp32?: boolean; setLook: (v: Look) => void }) {
  const id = `sensor-${control.kind}`
  const pin = `A${control.pin - 14}`
  if (control.kind === 'pot') {
    const r = potReading(look.pot)
    return (
      <div className="sensor">
        <label htmlFor={id}>Potentiometer knob</label>
        <input id={id} type="range" min={0} max={100} value={Math.round(look.pot * 100)} onChange={(e) => setLook({ ...look, pot: Number(e.target.value) / 100 })} />
        <output htmlFor={id}>{Math.round(look.pot * 100)}% · {pin} ≈ {r} ({((r * 5) / 1023).toFixed(2)} V)</output>
      </div>
    )
  }
  if (control.kind === 'light') {
    const r = lightReading(look.light)
    return (
      <div className="sensor">
        <label htmlFor={id}>Light level</label>
        <input id={id} type="range" min={0} max={100} value={Math.round(look.light * 100)} onChange={(e) => setLook({ ...look, light: Number(e.target.value) / 100 })} aria-valuetext={describeLightLevel(look.light)} />
        <output htmlFor={id}>{describeLightLevel(look.light)} · {pin} ≈ {r}</output>
      </div>
    )
  }
  const r = tmp36Reading(look.temp)
  return (
    <div className="sensor">
      <label htmlFor={id}>Room temperature</label>
      <input id={id} type="range" min={-10} max={50} value={look.temp} onChange={(e) => setLook({ ...look, temp: Number(e.target.value) })} aria-valuetext={`${look.temp} degrees Celsius`} />
      <output htmlFor={id}>{look.temp} °C · {esp32 ? `GPIO ${control.pin} ≈ ${Math.round(tmp36Volts(look.temp) * 1000)} mV` : `${pin} ≈ ${r} (${((r * 5) / 1023).toFixed(2)} V)`}</output>
    </div>
  )
}

/** Weather sliders for a BME280. */
function EnvSliders({ look, setLook }: { look: Look; setLook: (v: Look) => void }) {
  return (
    <>
      <div className="sensor">
        <label htmlFor="env-temp">Temperature</label>
        <input id="env-temp" type="range" min={-10} max={40} value={look.temp} onChange={(e) => setLook({ ...look, temp: Number(e.target.value) })} aria-valuetext={`${look.temp} degrees Celsius`} />
        <output htmlFor="env-temp">{look.temp} °C</output>
      </div>
      <div className="sensor">
        <label htmlFor="env-humidity">Humidity</label>
        <input id="env-humidity" type="range" min={10} max={100} value={look.humidity} onChange={(e) => setLook({ ...look, humidity: Number(e.target.value) })} aria-valuetext={`${look.humidity} percent`} />
        <output htmlFor="env-humidity">{look.humidity} % RH</output>
      </div>
      <div className="sensor">
        <label htmlFor="env-pressure">Air pressure</label>
        <input id="env-pressure" type="range" min={960} max={1050} value={look.pressure} onChange={(e) => setLook({ ...look, pressure: Number(e.target.value) })} aria-valuetext={`${look.pressure} hectopascals`} />
        <output htmlFor="env-pressure">{look.pressure} hPa{look.pressure < 1000 ? ' · stormy' : look.pressure > 1022 ? ' · settled' : ''}</output>
      </div>
    </>
  )
}
