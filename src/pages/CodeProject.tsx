import { useRef, useState } from 'react'
import { CheckCircle2, Copy, Lightbulb } from 'lucide-react'
import { CODE_PROJECTS } from '../content/coding'
import { projectById, projectProgress } from '../content/path'
import { useProjectProgress } from '../state/progress'
import { ConceptLinks, ProjectBar, SectionLinks, StepActions, StepNav } from '../components/ProjectGuide'
import NextUp from '../components/NextUp'
import RichText, { Inline } from '../components/RichText'
import { Board, Editor, Output, RunButton, VerdictNote } from '../components/CodeRunner'
import { useMarkedRun } from '../sim/useMarkedRun'
import '../components/coding.css'

/** A project that is all code: one program that grows step by step. */
export default function CodeProject({ id }: { id: string }) {
  const { lang, fileName, led, starter, steps } = CODE_PROJECTS.find(p => p.id === id)!
  const project = projectById(id)!
  const [p, update] = useProjectProgress(id)
  const { step, done } = projectProgress(project, p)
  const cur = steps[step]
  const code = p.sketches[id] ?? starter
  const passed = steps.map((_, i) => done || !!p.passed[id]?.[i])
  const last = step === steps.length - 1
  const [help, setHelp] = useState<'hint' | 'solution' | null>(null)
  const [copied, setCopied] = useState(false)
  const guide = useRef<HTMLElement>(null)
  const output = useRef<HTMLElement>(null)
  const editor = useRef<HTMLElement>(null)
  const sim = useMarkedRun(lang, code, cur.tests, () => update(s => ({ ...s, passed: { ...s.passed, [id]: { ...s.passed[id], [step]: true } } })))
  const setCode = (v: string) => update(s => ({ ...s, sketches: { ...s.sketches, [id]: v } }))
  const goTo = (i: number) => {
    sim.reset()
    setHelp(null)
    update(s => ({ ...s, projectStep: { ...s.projectStep, [id]: i } }))
    guide.current?.scrollTo(0, 0)
    window.scrollTo(0, 0)
  }
  const copy = () => navigator.clipboard.writeText(code).then(() => {
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }, () => {})
  return <div className="ide code-project">
    <ProjectBar project={project} modes={false}><RunButton sim={sim} /></ProjectBar>
    <SectionLinks sections={[['Lesson', guide], ['Code', editor], ['Output', output]]}><RunButton sim={sim} /></SectionLinks>
    <div className="ide-body">
      <aside className="ide-steps" ref={guide} tabIndex={-1} aria-label="Project steps">
        <StepNav titles={steps.map(s => s.title)} {...{ step, passed, goTo }} />
        <article className="step-card stack" key={step}>
          <h2>{cur.title}</h2>
          <RichText blocks={cur.text} />
          <div className={`task${passed[step] ? ' passed' : ''}`}>
            <h3>{passed[step] ? <><CheckCircle2 size={17} /> Task complete</> : 'Your task'}</h3>
            <ol className="task-list">{cur.task.map((t, i) => <li key={t}><span className="tick" aria-hidden="true">{passed[step] ? '✓' : i + 1}</span><span><Inline text={t} /></span></li>)}</ol>
            {!passed[step] && <>
              <button type="button" className="hint-button" aria-expanded={help === 'hint'} onClick={() => setHelp(help === 'hint' ? null : 'hint')}><Lightbulb size={16} />{help === 'hint' ? 'Hide hint' : 'Get a hint'}</button>
              {help === 'hint' && <div className="hint-box"><p><Inline text={cur.hint} /></p></div>}
              <button type="button" className="hint-button" aria-expanded={help === 'solution'} onClick={() => setHelp(help === 'solution' ? null : 'solution')}>{help === 'solution' ? 'Hide solution' : 'Show solution'}</button>
              {help === 'solution' && <><pre className="code-snippet" tabIndex={0}>{cur.solution}</pre>
                <button type="button" className="btn btn-ghost" onClick={() => { sim.reset(); setCode(cur.solution) }}>Replace my code</button></>}
            </>}
          </div>
          {sim.verdict && <VerdictNote verdict={sim.verdict} well={cur.well} />}
          <StepActions {...{ step, passed, goTo, done }} finish={() => update(s => ({ ...s, done: { ...s.done, [id]: true } }))}>
            <button type="button" className="btn btn-primary" onClick={sim.run}>Run & check</button>
          </StepActions>
        </article>
        {done && last ? <><p className="feedback good" role="status">Project complete.</p><NextUp after={id} /></> : <ConceptLinks project={project} />}
      </aside>
      <section className="ide-code" aria-label="Code editor" ref={editor} tabIndex={-1}>
        <Editor sim={sim} code={code} starter={starter} fileName={fileName} onChange={setCode}
          actions={<button type="button" onClick={copy}><Copy size={14} />{copied ? 'Copied' : 'Copy'}</button>} />
      </section>
      <section className="ide-centre" aria-label="Output" ref={output} tabIndex={-1}>
        {led && <div className="ide-stage"><Board lit={sim.lit} /></div>}
        <div className="ide-serial"><Output lang={lang} sim={sim} /></div>
      </section>
      <div className="mobile-related"><ConceptLinks project={project} /></div>
    </div>
  </div>
}
