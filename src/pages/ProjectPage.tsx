import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { PROJECTS } from '../content/projects'
import { useProgress } from '../state/progress'
import { parseSketch, runProgram, type LcdView, type PinState, type Program } from '../sim/sketch'
import { parsePython, runPython, type PyRunner, type Stmt } from '../sim/python'
import PiBrowser from '../components/PiBrowser'
import NextUp from '../components/NextUp'
import CodeEditor from '../components/CodeEditor'
import ModeToggle from '../components/ModeToggle'
import Workbench from '../components/Workbench'
import SerialMonitor, { appendSerial } from '../components/SerialMonitor'
import { describeLightLevel, lightReading, potReading, tmp36Reading } from '../sim/analog'
import type { CheckResult } from '../sim/build'
import type { AnalogControl } from '../content/projects'
import type { Look } from '../components/AnalogCircuits'

export default function ProjectRoute() {
  const { id } = useParams()
  const project = PROJECTS.find((x) => x.id === id)
  if (!project) {
    return (
      <div className="page narrow">
        <h1>Project not found</h1>
        <Link to="/path">Back to the learning path</Link>
      </div>
    )
  }
  // key resets all state when moving between projects
  return <ProjectPage key={project.id} projectId={project.id} />
}

function ProjectPage({ projectId }: { projectId: string }) {
  const project = PROJECTS.find((x) => x.id === projectId)!
  const { id: BLINK_ID, sketch: BLINK_SKETCH, steps: BLINK_STEPS, parts: PARTS, Circuit } = project
  const [p, update] = useProgress()
  const step = Math.min(p.projectStep[BLINK_ID] ?? 0, BLINK_STEPS.length - 1)
  const sim = p.mode === 'sim'
  const code = p.sketches[BLINK_ID] ?? BLINK_SKETCH
  const cur = BLINK_STEPS[step]
  const done = !!p.done[BLINK_ID]
  const [pressed, setPressedState] = useState(false)
  const pressedRef = useRef(false)
  const setPressed = (v: boolean) => {
    pressedRef.current = v
    setPressedState(v)
  }

  const [running, setRunning] = useState(false)
  const [pins, setPins] = useState<Record<number, PinState>>({})
  const [line, setLine] = useState<number | null>(null)
  const [warning, setWarning] = useState<string | null>(null)
  const [runError, setRunError] = useState<{ line: number; message: string } | null>(null)
  const [checked, setChecked] = useState<Record<string, boolean>>({})
  const [copied, setCopied] = useState(false)
  const [diy, setDiyState] = useState(false)
  const diyRef = useRef(false)
  const setDiy = (v: boolean) => {
    diyRef.current = v
    setDiyState(v)
  }
  const buildOk = useRef(false)
  const onCheck = useCallback((r: CheckResult | null) => {
    buildOk.current = !!r?.ok
  }, [])
  const [look, setLookState] = useState<Look>({ pot: 0.5, light: 0.7, temp: 21, humidity: 48, pressure: 1013 })
  const [lcd, setLcd] = useState<LcdView | null>(null)
  const lookRef = useRef(look)
  const setLook = (v: typeof look) => {
    lookRef.current = v
    setLookState(v)
  }
  const [serial, setSerial] = useState('')
  const python = project.lang === 'python'
  const usesSerial = python || /Serial\s*\./.test(code) || !!project.analog
  const parsed = useMemo(() => (python ? parsePython(code) : parseSketch(code)), [code, python])
  const runner = useRef<{ stop: () => void; request?: PyRunner['request'] } | null>(null)
  const [serving, setServing] = useState(false)

  const stop = () => {
    runner.current?.stop()
    runner.current = null
    setRunning(false)
    setLine(null)
    setPins({})
    setLcd(null)
    setServing(false)
  }

  const run = () => {
    stop()
    if (!parsed.ok) return
    setWarning(null)
    setRunError(null)
    setRunning(true)
    setSerial('')
    // On your own build, inputs only work once the circuit is right.
    const wired = () => !diyRef.current || buildOk.current
    const readAnalog = (pin: number) => {
      const c = project.analog?.find((a) => a.pin === pin)
      if (!c || !wired()) return null
      const l = lookRef.current
      return c.kind === 'pot' ? potReading(l.pot) : c.kind === 'light' ? lightReading(l.light) : tmp36Reading(l.temp)
    }
    const readInput = (pin: number) => (project.buttonPin === pin && pressedRef.current && wired() ? 0 : null)
    const readEnv = () => {
      const l = lookRef.current
      // A real sensor wobbles a little between readings.
      const jitter = () => (Math.random() - 0.5) * 0.1
      return { temperature: l.temp + 0.3 + jitter(), humidity: l.humidity + jitter() * 4, pressure: l.pressure * 100 + jitter() * 30 }
    }
    const i2c = (addr: number) => !!project.env && wired() && (python ? addr === 0x76 : addr === 0x27 || addr === 0x76)
    const onError = (e: { line: number; message: string }) => {
      setRunError(e)
      setRunning(false)
    }
    runner.current = python
      ? runPython(parsed.program as Stmt[], { readInput, i2c, readEnv, onServing: setServing, onOutput: (t) => setSerial((s) => appendSerial(s, t)), onPins: setPins, onLine: setLine, onWarning: setWarning, onError, onDone: () => { setRunning(false); setLine(null) } })
      : runProgram(parsed.program as Program, {
          readInput,
          readAnalog,
          i2c,
          readEnv,
          onLcd: (_name, v) => setLcd(v),
          onSerial: (t) => setSerial((s) => appendSerial(s, t)), onPins: setPins, onLine: setLine, onWarning: setWarning, onError })
  }

  const requestPage = useCallback((path: string) => runner.current?.request?.(path) ?? null, [])

  // Stop the simulation when leaving the page or switching to build mode.
  useEffect(() => () => runner.current?.stop(), [])
  useEffect(() => {
    // Leaving simulate mode ends the run; the state reset is intentional here.
    // oxlint-disable-next-line react/set-state-in-effect
    if (!sim) stop()
  }, [sim])

  const setCode = (v: string) => {
    if (running) stop()
    setWarning(null)
    setRunError(null)
    update((s) => ({ ...s, sketches: { ...s.sketches, [BLINK_ID]: v } }))
  }
  const goTo = (i: number) => update((s) => ({ ...s, projectStep: { ...s.projectStep, [BLINK_ID]: i } }))
  const finish = () => update((s) => ({ ...s, done: { ...s.done, [BLINK_ID]: true } }))

  // How bright an LED on each pin looks. In build mode every LED is drawn lit.
  const brightness = (pin: number) => {
    if (!sim) return 1
    const s = pins[pin]
    if (!running || !s) return 0
    if (s.pwm !== undefined) return s.pwm / 255
    if (s.dim) return 0.35
    if (!s.high) return 0
    return s.mode === 'OUTPUT' ? 1 : 0.35
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      // Clipboard blocked: the code is still selectable in the editor.
    }
  }

  return (
    <div className="page wide">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 16 }}>
        <div className="stack" style={{ gap: 6 }}>
          <Link to="/path" className="eyebrow">{project.eyebrow}</Link>
          <h1 style={{ fontSize: 34 }}>{project.title}</h1>
        </div>
        <ModeToggle label="Project mode" />
      </div>

      <div className="row">
        <section className="stack" style={{ flex: '1 1 340px', minWidth: 0, gap: 16 }}>
          <ol className="card" style={{ listStyle: 'none', margin: 0, padding: 0, overflow: 'hidden' }}>
            {BLINK_STEPS.map((s, i) => {
              const past = i < step || done
              return (
                <li key={s.title}>
                  <button type="button" onClick={() => goTo(i)} aria-current={i === step ? 'step' : undefined}
                    style={{ width: '100%', border: 0, borderBottom: '1px solid #F0F2F5', background: i === step ? 'var(--teal-soft)' : '#fff', padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 12, textAlign: 'left', cursor: 'pointer', fontWeight: 500, fontSize: 15, color: 'var(--ink)', minHeight: 48 }}>
                    <span style={{ flex: '0 0 28px', height: 28, borderRadius: '50%', background: past ? 'var(--teal)' : i === step ? 'var(--amber)' : 'var(--soft)', color: past ? '#fff' : 'var(--ink)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 13 }}>
                      {past ? '✓' : i + 1}
                    </span>
                    {s.title}
                  </button>
                </li>
              )
            })}
          </ol>

          <article className="card stack">
            <span className="muted" style={{ fontSize: 13, fontWeight: 600 }}>Step {step + 1} of {BLINK_STEPS.length}</span>
            <h2 style={{ fontSize: 24 }}>{cur.title}</h2>
            <p style={{ fontSize: 16, lineHeight: 1.6 }}>{!sim && cur.buildBody ? cur.buildBody : cur.body}</p>
            {(sim ? cur.tip : cur.buildTip ?? cur.tip) && <div className="tip">{sim ? cur.tip : cur.buildTip ?? cur.tip}</div>}
            {cur.theoryLink && <Link to={project.theory.href} style={{ fontWeight: 600, fontSize: 15 }}>Refresh: {project.theory.title}</Link>}
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, marginTop: 6 }}>
              <button type="button" className="btn btn-ghost" onClick={() => goTo(Math.max(0, step - 1))} disabled={step === 0}>Back</button>
              {step < BLINK_STEPS.length - 1 ? (
                <button type="button" className="btn btn-primary" onClick={() => goTo(step + 1)}>Next step</button>
              ) : done ? (
                <Link to="/path" className="btn btn-primary">Back to the path</Link>
              ) : (
                <button type="button" className="btn btn-primary" onClick={finish}>Finish project</button>
              )}
            </div>
            {done && step === BLINK_STEPS.length - 1 && <p style={{ color: 'var(--good)', fontWeight: 600 }}>Project complete. Nice work.</p>}
          </article>
          {done && step === BLINK_STEPS.length - 1 && <NextUp after={BLINK_ID} />}
        </section>

        <section className="stack" style={{ flex: '999 1 560px', minWidth: 0, gap: 16 }}>
          <div className="card stack" style={{ padding: 16, gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
                <h2 style={{ fontSize: 18 }}>{sim ? 'Simulator' : 'Wiring diagram'}</h2>
                {project.build && (
                  <div role="group" aria-label="Circuit" className="segmented small">
                    <button type="button" aria-pressed={!diy} onClick={() => setDiy(false)}>Ready-made</button>
                    <button type="button" aria-pressed={diy} onClick={() => setDiy(true)}>Build it yourself</button>
                  </div>
                )}
              </div>
              {sim && (
                <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  <span className="muted" style={{ fontSize: 14 }} aria-live="polite">{running ? 'Running' : parsed.ok ? 'Stopped' : 'Fix the code to run'}</span>
                  {running ? (
                    <button type="button" className="btn btn-ghost" onClick={stop}>Stop</button>
                  ) : (
                    <button type="button" className="btn btn-amber" onClick={run} disabled={!parsed.ok}>Run</button>
                  )}
                </div>
              )}
            </div>
            {diy && project.build ? (
              <>
                <p className="muted" style={{ fontSize: 14.5, lineHeight: 1.5 }}>{project.build.brief}</p>
                <Workbench storageKey={`spark-lab-build-v1:${project.build.id}`} challenge={project.build} onCheck={onCheck} look={look} lcd={sim && running ? lcd : null} servoAngles={(pin) => (sim && running ? pins[pin]?.servo : undefined)} brightness={brightness} doneNote={sim ? 'Press Run to try the sketch on your own build.' : 'Now build the same thing with your kit.'} pressed={sim && pressed} onPress={sim ? setPressed : undefined} />
              </>
            ) : (
              <Circuit brightness={brightness} pressed={sim && pressed} onPress={sim ? setPressed : undefined} look={look} pins={sim && running ? pins : undefined} lcd={sim && running ? lcd : null} serving={sim && serving} />
            )}
            {sim && project.analog?.map((c) => <SensorSlider key={c.pin} control={c} look={look} setLook={setLook} />)}
            {sim && project.env && <EnvSliders look={look} setLook={setLook} />}
            {sim && project.web && <PiBrowser serving={serving} request={requestPage} />}
            {sim && project.buttonPin !== undefined && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-ghost"
                  aria-pressed={pressed}
                  onPointerDown={() => setPressed(true)}
                  onPointerUp={() => setPressed(false)}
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

          {sim && usesSerial && <SerialMonitor text={serial} onClear={() => setSerial('')} running={running} title={python ? 'Terminal' : undefined} />}

          <CodeEditor
            fileName={project.fileName}
            value={code}
            onChange={setCode}
            activeLine={sim && running ? line : null}
            error={parsed.ok ? runError : parsed.error}
            warning={sim ? warning : null}
            actions={
              <span style={{ display: 'flex', gap: 8 }}>
                {code !== BLINK_SKETCH && (
                  <button type="button" className="btn btn-ghost-dark" style={{ minHeight: 32, padding: '4px 10px', fontSize: 13 }} onClick={() => setCode(BLINK_SKETCH)}>Reset code</button>
                )}
                <button type="button" className="btn btn-ghost-dark" style={{ minHeight: 32, padding: '4px 10px', fontSize: 13 }} onClick={copy}>{copied ? 'Copied' : 'Copy'}</button>
              </span>
            }
          />

          {!sim && (
            <div className="row" style={{ gap: 16 }}>
              <fieldset className="card stack" style={{ flex: '1 1 260px', padding: 18, gap: 8, margin: 0 }}>
                <legend className="sr-only">Parts checklist</legend>
                <h3 style={{ fontSize: 16 }} aria-hidden="true">Parts checklist</h3>
                {PARTS.map((part) => (
                  <label key={part} style={{ display: 'flex', gap: 10, alignItems: 'center', fontSize: 15, minHeight: 32 }}>
                    <input type="checkbox" checked={!!checked[part]} onChange={(e) => setChecked({ ...checked, [part]: e.target.checked })} /> {part}
                  </label>
                ))}
              </fieldset>
              <div className="card stack" style={{ flex: '1 1 260px', padding: 18, gap: 8 }}>
                <h3 style={{ fontSize: 16 }}>{python ? 'Run it on your Pi' : 'Upload to your board'}</h3>
                <ol style={{ margin: 0, paddingLeft: 20, fontSize: 15, lineHeight: 1.7 }}>
                  {python ? (
                    <>
                      <li>On the Pi, open Thonny (or a text editor) and paste the code.</li>
                      <li>Save it as {project.fileName} and press Run, or type python3 {project.fileName} in a terminal.</li>
                      <li>Press Stop in Thonny, or Ctrl+C in the terminal, to end it.</li>
                    </>
                  ) : (
                    <>
                      <li>Plug the Arduino into your laptop by USB.</li>
                      <li>Open the Arduino IDE and pick Board: Arduino Uno.</li>
                      <li>Copy the sketch above, paste it in and click Upload.</li>
                    </>
                  )}
                </ol>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}

function SensorSlider({ control, look, setLook }: { control: AnalogControl; look: Look; setLook: (v: Look) => void }) {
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
      <output htmlFor={id}>{look.temp} °C · {pin} ≈ {r} ({((r * 5) / 1023).toFixed(2)} V)</output>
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
