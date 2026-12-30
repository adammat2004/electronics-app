import { useRef, useState, type ReactNode } from 'react'
import { CheckCircle2, Lightbulb, RotateCcw } from 'lucide-react'
import { projectById, projectProgress } from '../content/path'
import { useProjectProgress } from '../state/progress'
import { ConceptLinks, ProjectBar, SectionLinks, StepActions, StepNav } from '../components/ProjectGuide'
import NextUp from '../components/NextUp'
import '../components/lessonkit.css'
import './labs.css'

export interface Experiment {
  title: string
  body: string
  task: string
  hint: string
  /** Explain the result or give the learner a specific next adjustment. */
  success: string
  error: string | null
}

interface LabProps {
  id: string
  steps: Experiment[]
  children: ReactNode
  reset: () => void
  hardware: ReactNode
}

export default function Lab({ id, steps, children, reset, hardware }: LabProps) {
  const project = projectById(id)!
  const [p, update] = useProjectProgress(id)
  const { step, done } = projectProgress(project, p)
  const [hint, setHint] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const passed = steps.map((_, i) => done || !!p.passed[id]?.[i])
  const guide = useRef<HTMLElement>(null)
  const workspace = useRef<HTMLElement>(null)
  const cur = steps[step]
  const last = step === steps.length - 1

  const goTo = (i: number) => {
    update(s => ({ ...s, projectStep: { ...s.projectStep, [id]: i } }))
    setHint(false)
    setError(null)
    guide.current?.scrollTo(0, 0)
    window.scrollTo(0, 0)
  }
  const check = () => {
    setError(cur.error)
    if (!cur.error) update(s => ({ ...s, passed: { ...s.passed, [id]: { ...s.passed[id], [step]: true } } }))
  }
  const finish = () => update(s => ({ ...s, done: { ...s.done, [id]: true } }))

  return (
    <div className={`lab lab-${id}`}>
      <ProjectBar project={project} />
      <SectionLinks sections={[[passed[step] ? 'Next step' : 'Lesson', guide], ['Experiment', workspace]]}>
        {!passed[step] && <button className="btn btn-primary" onClick={() => { check(); guide.current?.scrollIntoView({ block: 'start' }) }}>Check result</button>}
      </SectionLinks>
      <div className="page lab-layout">
        <aside className="card lab-guide" ref={guide} tabIndex={-1}>
          <StepNav titles={steps.map(s => s.title)} {...{ step, passed, goTo }} />
          <h2>{cur.title}</h2>
          <p>{cur.body}</p>
          <div className={`lab-task${passed[step] ? ' passed' : ''}`}>
            <h3>{passed[step] ? <><CheckCircle2 size={18} />Task complete</> : 'Your task'}</h3>
            <p>{cur.task}</p>
            {passed[step] ? <p role="status">{cur.success}</p> : <>
              <button className="hint-button" onClick={() => setHint(!hint)} aria-expanded={hint}><Lightbulb size={17} />{hint ? 'Hide hint' : 'Get a hint'}</button>
              {hint && <p className="tip">{cur.hint}</p>}
              {error && <p className="feedback bad" role="status">{error}</p>}
            </>}
          </div>
          <StepActions {...{ step, passed, goTo, finish, done }}>
            <button type="button" className="btn btn-primary" onClick={check}>Check result</button>
          </StepActions>
          {done && last ? <><p className="feedback good" role="status">Project complete.</p><NextUp after={id} /></> : <ConceptLinks project={project} />}
        </aside>
        <section className="lab-workspace" ref={workspace} tabIndex={-1} onChange={() => setError(null)}>
          {p.mode === 'build' && <section className="card hardware">
            <h2>Build for real</h2>
            <p>Check your design in the simulator, then follow this guide with your kit.</p>
            {hardware}
          </section>}
          <div className="card lab-bench">
            <div className="bench-title"><span><span className="live-dot" />Live simulation</span>
              <button className="hint-button" onClick={() => { reset(); setError(null) }}><RotateCcw size={15} /> Reset controls</button>
            </div>
            {children}
          </div>
        </section>
        <div className="mobile-related"><ConceptLinks project={project} /></div>
      </div>
    </div>
  )
}
