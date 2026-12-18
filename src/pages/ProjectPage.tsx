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
import { TASKS, failedCheck } from '../content/tasks'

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
  const tasks = TASKS[BLINK_ID] ?? []
  const startsOnBuild = sim && tasks[step]?.task.kind === 'build' && !!project.build
  const [diy, setDiyState] = useState(startsOnBuild)
  const diyRef = useRef(startsOnBuild)
  const setDiy = (v: boolean) => {
    diyRef.current = v
    setDiyState(v)
  }
  const buildOk = useRef(false)
  const [buildResult, setBuildResult] = useState<CheckResult | null>(null)
  const onCheck = useCallback((r: CheckResult | null) => {
    buildOk.current = !!r?.ok
    setBuildResult(r)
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

  // Codecademy-style tasks: each step has something to do, a Check, hints and (for code) a solution.
  const [runSeen, setRunSeen] = useState(false)
  const [pressSeen, setPressSeen] = useState(false)
  // A code change that only reacts to input (like a button) still counts once it has run cleanly for a moment.
  const [runLong, setRunLong] = useState(false)
  const runTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [lastRunCode, setLastRunCode] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null)
  const [hints, setHints] = useState(0)
  const [picked, setPicked] = useState<number | null>(null)
  const ownPassed = p.passed?.[BLINK_ID]
  // Saves from before tasks existed: count the steps already walked through as passed.
  const walked = ownPassed ? 0 : (p.projectStep[BLINK_ID] ?? 0)
  const passed = BLINK_STEPS.map((_, i) => !!ownPassed?.[i] || i < walked || !!p.done[BLINK_ID] || !tasks[i])
  const reachable = passed.findIndex((x) => !x)
  const unlockedTo = reachable < 0 ? BLINK_STEPS.length - 1 : reachable
  const st = tasks[step]

  const stop = () => {
    if (runTimer.current) clearTimeout(runTimer.current)
    setRunLong(false)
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
    setRunSeen(false)
    setPressSeen(false)
    setRunLong(false)
    runTimer.current = setTimeout(() => setRunLong(true), 1500)
    setLastRunCode(code)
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
  const goTo = (i: number) => {
    update((s) => ({ ...s, projectStep: { ...s.projectStep, [BLINK_ID]: i } }))
    setFeedback(null)
    setHints(0)
    setPicked(null)
    if (sim && project.build && tasks[i]?.task.kind === 'build') setDiy(true)
  }
  const finish = () => update((s) => ({ ...s, done: { ...s.done, [BLINK_ID]: true } }))

  const pass = (text: string) => {
    update((s) => ({ ...s, passed: { ...s.passed, [BLINK_ID]: { ...(s.passed?.[BLINK_ID] ?? {}), [step]: true } } }))
    setFeedback({ ok: true, text })
  }
  const praise = ['Nice work.', 'Spot on.', 'That’s it.', 'Great, it works.']
  const nice = praise[step % praise.length]

  // Notice the sketch doing something while it runs.
  const active = running && (Object.values(pins).some((x) => x.high || (x.pwm ?? 0) > 0 || x.servo !== undefined) || serial !== '' || !!lcd || serving)
  useEffect(() => {
    // Recording what happened during the run; the flags reset when Run is pressed again.
    // oxlint-disable-next-line react/set-state-in-effect
    if (active) setRunSeen(true)
  }, [active])
  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect
    if (running && pressed) setPressSeen(true)
  }, [running, pressed])
  // Run and code tasks check themselves as soon as the run shows it works, like pressing Run on Codecademy.
  const autoPass = sim && running && runSeen && !!st && !passed[step] && (
    (st.task.kind === 'run' && (!st.task.press || pressSeen)) ||
    (st.task.kind === 'code' && lastRunCode === code && !failedCheck(st.task, code) && !runError)
  ) || (
    sim && running && runLong && st?.task.kind === 'code' && !passed[step] && lastRunCode === code && !failedCheck(st.task, code) && !runError
  )
  useEffect(() => {
    if (!autoPass) return
    const t = setTimeout(() => pass(nice), 600)
    return () => clearTimeout(t)
    // pass/nice only change with the step, which also changes autoPass
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [autoPass])

  const check = () => {
    if (!st) return
    const t = st.task
    if (t.kind === 'quiz') {
      if (picked === null) return setFeedback({ ok: false, text: 'Pick an answer first.' })
      return picked === t.answer ? pass(`${nice} ${t.why}`) : setFeedback({ ok: false, text: 'Not quite. Have another read of the step and try again.' })
    }
    if (t.kind === 'build') {
      if (!sim) return pass('Great. On to the next step.')
      if (!diy) {
        setDiy(true)
        return setFeedback({ ok: false, text: 'Build it on the breadboard first. The parts tray is open now.' })
      }
      if (buildResult?.ok) return pass(`${nice} Every part is in the right place.`)
      return setFeedback({ ok: false, text: buildResult?.messages[0] ?? 'Not quite yet. Keep wiring.' })
    }
    if (t.kind === 'run') {
      if (!sim) return pass('Great. On to the next step.')
      if (!running) return setFeedback({ ok: false, text: 'Press Run first and watch it work.' })
      if (t.press && !pressSeen) return setFeedback({ ok: false, text: 'Now hold the button while it runs.' })
      return setFeedback({ ok: false, text: 'Give it a moment to start…' })
    }
    const bad = failedCheck(t, code)
    if (bad) return setFeedback({ ok: false, text: bad.hint })
    if (!parsed.ok) return setFeedback({ ok: false, text: 'Your change looks right, but there is an error in the code. See the red message under it.' })
    if (!sim) return pass(`${nice} Upload it to your board to try it.`)
    if (!(running && lastRunCode === code)) return setFeedback({ ok: false, text: 'Looks right. Press Run to test it.' })
    if (!runSeen && !runLong) return setFeedback({ ok: false, text: 'Give it a moment to start…' })
    pass(nice)
  }
  const showSolution = () => {
    if (st?.solution) setCode(st.solution)
  }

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

  const pinNames = (n: number) => (python ? `GPIO${n}` : n >= 14 ? `A${n - 14}` : `D${n}`)
  const pinSummary = Object.entries(pins)
    .filter(([, s]) => s.mode === 'OUTPUT')
    .slice(0, 4)
    .map(([n, s]) => `${pinNames(Number(n))} ${s.pwm !== undefined ? `PWM ${s.pwm}` : s.high ? 'HIGH' : 'LOW'}`)
    .join(' · ')
  const isPassed = passed[step]
  const checkLabel = !st ? '' : st.task.kind === 'quiz' ? 'Check answer' : !sim && (st.task.kind === 'build' || st.task.kind === 'run') ? 'I’ve done it' : 'Check'
  const quizTask = st?.task.kind === 'quiz' ? st.task : null
  const stepCard = (
    <article className="card stack step-card">
      <span className="label">Step {step + 1} of {BLINK_STEPS.length}</span>
      <h2>{cur.title}</h2>
      <p>{!sim && cur.buildBody ? cur.buildBody : cur.body}</p>
      {(sim ? cur.tip : cur.buildTip ?? cur.tip) && <div className="tip">{sim ? cur.tip : cur.buildTip ?? cur.tip}</div>}
      {cur.theoryLink && <Link to={project.theory.href} style={{ fontWeight: 600, fontSize: 14 }}>Refresh: {project.theory.title}</Link>}

      {st && (
        <div className={`task${isPassed ? ' passed' : ''}`}>
          <span className="label task-label">{isPassed ? '✓ Task complete' : 'Your task'}</span>
          <ol className="task-list">
            {st.instructions.map((x, i) => (
              <li key={i}><span className="tick" aria-hidden="true">{isPassed ? '✓' : i + 1}</span>{x}</li>
            ))}
          </ol>
          {quizTask && (
            <fieldset className="quiz">
              <legend>{quizTask.q}</legend>
              {quizTask.options.map((o, i) => {
                const chosen = isPassed ? i === quizTask.answer : picked === i
                return (
                  <button key={o} type="button" aria-pressed={chosen} disabled={isPassed} className={isPassed && i === quizTask.answer ? 'right' : undefined}
                    onClick={() => { setPicked(i); setFeedback(null) }}>
                    <span className="radio" aria-hidden="true" />{o}
                  </button>
                )
              })}
            </fieldset>
          )}
          {!isPassed && hints > 0 && st.hints && (
            <div className="hint-box">
              {st.hints.slice(0, hints).map((h) => <p key={h}><strong>Hint:</strong> {h}</p>)}
            </div>
          )}
          {feedback && <p className={`feedback ${feedback.ok ? 'good' : 'bad'}`} role="status">{feedback.ok ? '✓ ' : ''}{feedback.text}</p>}
          {!isPassed && (
            <div className="task-actions">
              {(st.hints?.length ?? 0) > hints ? (
                <button type="button" className="btn btn-ghost btn-tiny" onClick={() => setHints((h) => h + 1)}>Get a hint</button>
              ) : st.solution ? (
                <button type="button" className="btn btn-ghost btn-tiny" onClick={showSolution}>Show solution</button>
              ) : <span />}
              <button type="button" className="btn btn-primary" onClick={check}>{checkLabel}</button>
            </div>
          )}
        </div>
      )}

      <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
        <button type="button" className="btn btn-ghost" style={{ flex: 1 }} onClick={() => goTo(Math.max(0, step - 1))} disabled={step === 0}>Back</button>
        {step < BLINK_STEPS.length - 1 ? (
          <button type="button" className="btn btn-dark" style={{ flex: 2 }} onClick={() => goTo(step + 1)} disabled={!isPassed} title={isPassed ? undefined : 'Finish the task to unlock the next step'}>Next step</button>
        ) : done ? (
          <Link to="/path" className="btn btn-dark" style={{ flex: 2 }}>Back to the path</Link>
        ) : (
          <button type="button" className="btn btn-dark" style={{ flex: 2 }} onClick={finish} disabled={!isPassed}>Finish project</button>
        )}
      </div>
      {done && step === BLINK_STEPS.length - 1 && <p style={{ color: 'var(--good)', fontWeight: 600, fontSize: 14 }}>Project complete. Nice work.</p>}
    </article>
  )

  return (
    <div className="ide">
      <div className="ide-bar">
        <div className="ide-title">
          <Link to="/projects" className="muted" style={{ textDecoration: 'none' }}>Projects /</Link>
          <h1>{project.title}</h1>
          <span className="file-chip">{project.fileName}</span>
        </div>
        <div className="ide-actions">
          {project.build && (
            <div role="group" aria-label="Circuit" className="segmented small">
              <button type="button" aria-pressed={!diy} onClick={() => setDiy(false)}>Ready-made</button>
              <button type="button" aria-pressed={diy} onClick={() => setDiy(true)}>Build it yourself</button>
            </div>
          )}
          <ModeToggle label="Project mode" small />
          {sim && (running ? (
            <button type="button" className="btn btn-ghost run-btn" onClick={stop}>
              <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><rect x="1" y="1" width="10" height="10" rx="2" fill="currentColor" /></svg>Stop
            </button>
          ) : (
            <button type="button" className="btn btn-primary run-btn" onClick={run} disabled={!parsed.ok}>
              <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 1l9 5-9 5z" fill="currentColor" /></svg>Run
            </button>
          ))}
        </div>
      </div>

      <div className="ide-body">
        <aside className="ide-steps">
          <span className="label" style={{ marginBottom: 6 }}>Steps · {step + 1} / {BLINK_STEPS.length}</span>
          <ol className="step-list">
            {BLINK_STEPS.map((s, i) => {
              const past = passed[i] && !!tasks[i]
              return (
                <li key={s.title}>
                  <button type="button" onClick={() => goTo(i)} aria-current={i === step ? 'step' : undefined} className={past ? 'past' : undefined} disabled={i > unlockedTo} title={i > unlockedTo ? 'Finish the earlier steps first' : undefined}>
                    <span className="step-mark">{past ? '✓' : i > unlockedTo ? <svg width="10" height="10" viewBox="0 0 10 10" aria-label="locked"><rect x="1.5" y="4.5" width="7" height="5" rx="1" fill="currentColor" /><path d="M3 4.5V3a2 2 0 0 1 4 0v1.5" fill="none" stroke="currentColor" strokeWidth="1.2" /></svg> : i + 1}</span>
                    {s.title}
                  </button>
                </li>
              )
            })}
          </ol>
          {stepCard}
          {project.build && (
            <button type="button" className={`diy-callout${diy ? ' on' : ''}`} onClick={() => setDiy(!diy)} aria-pressed={diy}>
              <svg width="36" height="36" viewBox="0 0 36 36" aria-hidden="true"><rect width="36" height="36" rx="8" fill="#FEF3C7" /><rect x="7" y="16" width="22" height="5" rx="2.5" fill="#D9B98B" /><rect x="12" y="16" width="2" height="5" fill="#B91C1C" /><rect x="16" y="16" width="2" height="5" fill="#B91C1C" /><rect x="20" y="16" width="2" height="5" fill="#7C3F12" /><path d="M4 18.5h3M29 18.5h3" stroke="#64748B" strokeWidth="1.6" /></svg>
              <span className="stack" style={{ gap: 2 }}>
                <strong>{diy ? 'Back to the ready-made circuit' : 'Build it yourself'}</strong>
                <span>{diy ? 'Your own build is saved.' : 'Drag resistors, LEDs and wires from the parts tray onto the breadboard.'}</span>
              </span>
            </button>
          )}
          {done && step === BLINK_STEPS.length - 1 && <NextUp after={BLINK_ID} />}
        </aside>

        <section className="ide-centre">
          <div className={`ide-stage${diy && project.build ? ' diy' : ''}`}>
            <div className="stage-chips" aria-live="polite">
              {sim ? (
                <>
                  <span className={`chip${running ? ' on' : ''}`}>{running ? '● RUNNING' : parsed.ok ? '○ STOPPED' : '! FIX THE CODE TO RUN'}</span>
                  {running && pinSummary && <span className="chip">{pinSummary}</span>}
                </>
              ) : (
                <span className="chip">WIRING DIAGRAM</span>
              )}
            </div>
            {diy && project.build ? (
              <div className="stack" style={{ gap: 10, width: '100%' }}>
                <p className="muted" style={{ fontSize: 14.5, lineHeight: 1.5 }}>{project.build.brief}</p>
                <Workbench storageKey={`spark-lab-build-v1:${project.build.id}`} challenge={project.build} onCheck={onCheck} look={look} lcd={sim && running ? lcd : null} servoAngles={(pin) => (sim && running ? pins[pin]?.servo : undefined)} brightness={brightness} doneNote={sim ? 'Press Run to try the sketch on your own build.' : 'Now build the same thing with your kit.'} pressed={sim && pressed} onPress={sim ? setPressed : undefined} />
              </div>
            ) : (
              <div className="stage-art">
                <Circuit brightness={brightness} pressed={sim && pressed} onPress={sim ? setPressed : undefined} look={look} pins={sim && running ? pins : undefined} lcd={sim && running ? lcd : null} serving={sim && serving} />
              </div>
            )}
          </div>

          {sim && (project.analog || project.env || project.web || project.buttonPin !== undefined) && (
            <div className="ide-controls">
              {project.analog?.map((c) => <SensorSlider key={c.pin} control={c} look={look} setLook={setLook} />)}
              {project.env && <EnvSliders look={look} setLook={setLook} />}
              {project.web && <PiBrowser serving={serving} request={requestPage} />}
              {project.buttonPin !== undefined && (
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
          )}

          {sim && usesSerial && <div className="ide-serial"><SerialMonitor text={serial} onClear={() => setSerial('')} running={running} title={python ? 'Terminal' : undefined} /></div>}

          {!sim && (
            <div className="ide-controls row" style={{ gap: 16 }}>
              <fieldset className="card stack" style={{ flex: '1 1 260px', padding: 18, gap: 8, margin: 0 }}>
                <legend className="sr-only">Parts checklist</legend>
                <span className="label" aria-hidden="true">Parts checklist</span>
                {PARTS.map((part) => (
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
                      <li>Plug the Arduino into your laptop by USB.</li>
                      <li>Open the Arduino IDE and pick Board: Arduino Uno.</li>
                      <li>Copy the sketch, paste it in and click Upload.</li>
                    </>
                  )}
                </ol>
              </div>
            </div>
          )}
        </section>

        <section className="ide-code">
          <CodeEditor
            fileName={project.fileName}
            value={code}
            onChange={setCode}
            activeLine={sim && running ? line : null}
            error={parsed.ok ? runError : parsed.error}
            warning={sim ? warning : null}
            actions={
              <span style={{ display: 'flex', gap: 6 }}>
                {code !== BLINK_SKETCH && (
                  <button type="button" className="btn btn-ghost btn-tiny" onClick={() => setCode(BLINK_SKETCH)}>Reset</button>
                )}
                <button type="button" className="btn btn-ghost btn-tiny" onClick={copy}>{copied ? 'Copied' : 'Copy'}</button>
              </span>
            }
          />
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
