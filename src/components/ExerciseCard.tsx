import { useState, type ReactNode } from 'react'
import { Check, Lightbulb } from 'lucide-react'
import type { Exercise } from '../content/coding/types'
import type { Lang } from '../sim/coding'
import { useMarkedRun } from '../sim/useMarkedRun'
import { useProgress } from '../state/progress'
import { Inline } from './RichText'
import { Board, Editor, Output, RunButton, VerdictNote } from './CodeRunner'
import './coding.css'

/** A piece of code to write, run and have marked. It counts as goal `n` of its lesson. `children` explain it first. */
export default function ExerciseCard({ id, lang, exercise: x, n, title, children }: { id: string; lang: Lang; exercise: Exercise; n: number; title: string; children?: ReactNode }) {
  const [p, update] = useProgress()
  const key = `${id}:${n}`
  const code = p.sketches[key] ?? x.starter
  const passed = !!p.passed[id]?.[n]
  const [help, setHelp] = useState<'hint' | 'solution' | null>(null)
  const sim = useMarkedRun(lang, code, x.tests, () => update(s => ({ ...s, passed: { ...s.passed, [id]: { ...s.passed[id], [n]: true } } })))
  const setCode = (v: string) => update(s => ({ ...s, sketches: { ...s.sketches, [key]: v } }))
  return <section className="try-it split code-exercise" aria-label={title}>
    <div className="split-side">
      <span className="eyebrow">Write some code</span>
      <h2>{title}</h2>
      {children && <div className="prose">{children}</div>}
      <div className="try-goals">
        <div className="try-head"><h3>Your task</h3>{passed && <span className="pill done"><Check size={13} strokeWidth={3} /> Done</span>}</div>
        <ol className="code-task">{x.task.map(t => <li key={t}><Inline text={t} /></li>)}</ol>
      </div>
    </div>
    <div className={`split-main ${x.led || x.rig ? 'with-board' : ''}`}>
      <div className="code-write">
        <Editor sim={sim} code={code} starter={x.starter} fileName={lang === 'python' ? 'main.py' : 'sketch.ino'} onChange={setCode} />
        <div className="code-actions">
          <RunButton sim={sim} />
          <button type="button" className="hint-button" aria-expanded={help === 'hint'} onClick={() => setHelp(help === 'hint' ? null : 'hint')}><Lightbulb size={16} />{help === 'hint' ? 'Hide hint' : 'Get a hint'}</button>
          <button type="button" className="hint-button" aria-expanded={help === 'solution'} onClick={() => setHelp(help === 'solution' ? null : 'solution')}>{help === 'solution' ? 'Hide solution' : 'Show solution'}</button>
        </div>
        {help === 'hint' && <p className="tip"><Inline text={x.hint} /></p>}
        {help === 'solution' && <div className="stack">
          <pre className="code-snippet" tabIndex={0}>{x.solution}</pre>
          <button type="button" className="btn btn-ghost use-solution" onClick={() => { sim.reset(); setCode(x.solution); setHelp(null) }}>Replace my code</button>
        </div>}
        {sim.verdict && <VerdictNote verdict={sim.verdict} well={x.well} />}
      </div>
      <div className="code-watch">
        {(x.led || x.rig) && <Board sim={sim} rig={x.rig} />}
        <Output lang={lang} sim={sim} />
      </div>
    </div>
  </section>
}
