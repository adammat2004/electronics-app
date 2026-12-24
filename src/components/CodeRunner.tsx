import { useEffect, useRef, useState, type ReactNode } from 'react'
import { CheckCircle2, CornerDownLeft, Play, RotateCcw, Square, XCircle } from 'lucide-react'
import type { Lang, Verdict } from '../sim/coding'
import type { MarkedRun } from '../sim/useMarkedRun'
import CodeEditor from './CodeEditor'
import BlinkCircuit, { FaderCircuit } from './BlinkCircuit'
import ButtonCircuit from './ButtonCircuit'
import { DimmerCircuit } from './AnalogCircuits'
import { PiButtonCircuit } from './PiCircuits'
import type { Rig } from '../content/coding/types'
import SerialMonitor from './SerialMonitor'
import { HoldButton, Slide } from './LessonKit'

/** What the program prints, and a box for answering input(). */
export function Output({ lang, sim }: { lang: Lang; sim: MarkedRun }) {
  const [draft, setDraft] = useState('')
  const box = useRef<HTMLInputElement>(null)
  useEffect(() => { if (sim.waiting) box.current?.focus({ preventScroll: true }) }, [sim.waiting])
  return <div className="code-output">
    <SerialMonitor text={sim.out} onClear={sim.clear} running={sim.running} title={lang === 'python' ? 'Terminal' : undefined} />
    {sim.waiting && <form className="type-line" onSubmit={e => {
      e.preventDefault()
      sim.type(draft)
      setDraft('')
    }}>
      <input ref={box} value={draft} onChange={e => setDraft(e.target.value)} aria-label="Type your answer" placeholder="Type here, then press Enter" autoComplete="off" />
      <button type="submit" className="btn btn-primary"><CornerDownLeft size={16} />Enter</button>
    </form>}
  </div>
}

/** The circuit the code controls. */
export function Board({ sim, rig }: { sim: MarkedRun; rig?: Rig }) {
  const { brightness, pressed, press, dial, setDial } = sim
  return <div className="code-board">
    {rig === 'fade' ? <FaderCircuit brightness={brightness} />
      : rig === 'button' ? <ButtonCircuit {...{ brightness, pressed }} onPress={press} />
      : rig === 'pi' ? <PiButtonCircuit {...{ brightness, pressed }} onPress={press} />
      : rig === 'dial' ? <DimmerCircuit brightness={brightness} look={{ pot: dial / 100, light: 0, temp: 0, humidity: 0, pressure: 0, distance: 0, motion: false }} />
      : <BlinkCircuit brightness={brightness} />}
    {rig === 'dial' && <div className="lab-controls"><Slide label="Knob on A0" value={dial} min={0} max={100} unit="%" onChange={setDial} /></div>}
    {(rig === 'button' || rig === 'pi') && <HoldButton pressed={pressed} onPress={press} />}
  </div>
}

export function VerdictNote({ verdict, well }: { verdict: Verdict; well: string }) {
  if (verdict.ok) return <div className="verdict-note good" role="status"><CheckCircle2 size={19} /><p><strong>That works.</strong> {well}</p></div>
  return <div className="verdict-note bad" role="status"><XCircle size={19} /><div>
    <p><strong>Not yet.</strong> {verdict.message}</p>
    {(verdict.expected !== undefined || verdict.got !== undefined) && <div className="compare">
      {verdict.expected !== undefined && <div><span>It should print</span><pre tabIndex={0}>{verdict.expected}</pre></div>}
      <div><span>Yours printed</span><pre tabIndex={0}>{verdict.got || '(nothing)'}</pre></div>
    </div>}
  </div></div>
}

export function RunButton({ sim }: { sim: MarkedRun }) {
  return sim.running
    ? <button type="button" className="btn btn-ghost run-btn" onClick={sim.stop}><Square size={13} fill="currentColor" />Stop</button>
    : <button type="button" className="btn btn-primary run-btn" onClick={sim.run}><Play size={14} fill="currentColor" />Run</button>
}

export function Editor({ sim, code, starter, fileName, onChange, actions }: { sim: MarkedRun; code: string; starter: string; fileName: string; onChange: (v: string) => void; actions?: ReactNode }) {
  const set = (v: string) => {
    sim.reset()
    onChange(v)
  }
  return <CodeEditor fileName={fileName} value={code} onChange={set} error={sim.error} warning={sim.warning}
    actions={<span className="editor-actions">
      {code !== starter && <button type="button" onClick={() => set(starter)}><RotateCcw size={14} />Reset</button>}
      {actions}
    </span>} />
}
