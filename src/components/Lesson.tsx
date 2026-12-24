import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, BookOpen, Check, ChevronDown, ChevronLeft, CircleHelp, CircuitBoard, Flag, FlaskConical, Play } from 'lucide-react'
import { conceptById, projectById, projectsFor } from '../content/path'
import { activeTrack, nextAfter, trackHref } from '../content/tracks'
import { useProgress } from '../state/progress'
import LevelEyebrow from './LevelEyebrow'
import NextUp from './NextUp'
import Quiz, { type Question } from './Quiz'
import { lessonSteps, stepDone, type Step } from './lessonSteps'
import '../labs/labs.css'
import './lessonkit.css'
import './lesson.css'

const ICONS = { intro: Play, read: BookOpen, do: FlaskConical, quiz: CircleHelp, end: Flag }

/** A lesson, shown one step at a time. See lessonSteps for how `children` are divided. `goals` is how many tasks it sets. */
export default function Lesson({ id, lead, quiz, goals, children }: { id: string; lead: string; quiz: Question[]; goals: number; children: ReactNode }) {
  const [p, update] = useProgress()
  const [params, setParams] = useSearchParams()
  const { title } = conceptById(id)!
  // Set by the links on a project page, so the learner can go back to it.
  const { state } = useLocation()
  const from = state?.project ? projectById(state.project) : undefined
  const { steps, note } = lessonSteps(children, title)
  const isDone = (i: number) => stepDone(steps[i], i, id, quiz, p)
  // Without a step in the address, pick up at the first unfinished one.
  const [resume] = useState(() => p.done[id] ? 0 : Math.max(0, steps.findIndex((_, i) => !isDone(i))))
  const asked = Number(params.get('step') ?? NaN)
  const at = Number.isInteger(asked) ? Math.min(steps.length, Math.max(1, asked)) - 1 : resume
  const step = steps[at]
  const [question, setQuestion] = useState(() => Math.max(0, quiz.findIndex((q, i) => p.quiz[id]?.[i] !== q.right)))
  const complete = Array.from({ length: goals }, (_, i) => p.passed[id]?.[i]).every(Boolean) && steps.every((s, i) => s.kind !== 'quiz' || isDone(i))
  const track = activeTrack(p)

  const view = useRef<HTMLDivElement>(null)
  const shown = useRef(at)
  useEffect(() => {
    if (shown.current === at) return
    shown.current = at
    window.scrollTo(0, 0)
    view.current?.focus({ preventScroll: true })
  }, [at])

  const finished = step.kind === 'end' && complete
  useEffect(() => {
    if (finished) update(s => s.done[id] ? s : { ...s, done: { ...s.done, [id]: true } })
  }, [finished, id, update])

  const go = (i: number) => {
    const next = new URLSearchParams(params)
    next.set('step', String(i + 1))
    setParams(next, { state })
  }
  const forward = () => {
    if (step.kind === 'quiz' && question < quiz.length - 1) return setQuestion(question + 1)
    if (step.kind === 'intro' || step.kind === 'read') update(s => ({ ...s, read: { ...s.read, [id]: { ...s.read?.[id], [at]: true } } }))
    go(at + 1)
  }
  const back = () => step.kind === 'quiz' && question > 0 ? setQuestion(question - 1) : go(at - 1)

  const skip = step.kind === 'do' && !isDone(at)
  const answered = step.kind !== 'quiz' || p.quiz[id]?.[question] === quiz[question].right
  const label = skip ? 'Skip for now'
    : step.kind !== 'quiz' ? 'Continue' : question < quiz.length - 1 ? 'Next question' : 'Finish lesson'

  return <div className="lesson">
    <div className="lesson-bar">
      <Link to={from ? from.href : trackHref(track)} className="lesson-exit"><ChevronLeft size={18} /><span>{from ? `Return to ${from.title}` : track ? track.title : 'All paths'}</span></Link>
      {step.kind !== 'intro' && <h1>{title}</h1>}
      <StepMenu steps={steps} at={at} isDone={isDone} onGo={go} />
    </div>
    <div className={`lesson-view step-${step.kind}`} ref={view} tabIndex={-1} role="group" aria-label={`Step ${at + 1} of ${steps.length}`} key={at}>
      {step.kind === 'intro' && <>
        <div className="lesson-intro">
          <LevelEyebrow concept={id} />
          <h1>{title}</h1>
          <p className="lead">{lead}</p>
          <button type="button" className="btn btn-primary" onClick={forward}>Start lesson<ArrowRight size={17} /></button>
        </div>
        <section className="lesson-plan">
          <h2>In this lesson</h2>
          <ol>{steps.slice(1, -1).map((s, i) => {
            const Icon = ICONS[s.kind]
            return <li key={i}><Icon size={18} aria-hidden="true" /><span>{s.title}</span></li>
          })}</ol>
        </section>
      </>}
      {step.kind === 'read' && <article className="prose"><h2>{step.title}</h2>{step.body}</article>}
      {step.kind === 'do' && step.body}
      {step.kind === 'quiz' && <Quiz lessonId={id} questions={quiz} at={question} />}
      {step.kind === 'end' && <End id={id} complete={complete || !!p.done[id]} note={note} todo={steps.flatMap((s, i) => (s.kind === 'do' || s.kind === 'quiz') && !isDone(i) ? [[s, i] as const] : [])} onGo={go} />}
    </div>
    {step.kind !== 'intro' && <div className="lesson-nav">
      <button type="button" className="btn btn-ghost" onClick={back}><ArrowLeft size={17} />Back</button>
      {step.kind !== 'end' && <button type="button" className={`btn ${skip ? 'btn-ghost' : 'btn-primary'}`} disabled={!answered} onClick={forward}>{label}<ArrowRight size={17} /></button>}
    </div>}
  </div>
}

function StepMenu({ steps, at, isDone, onGo }: { steps: Step[]; at: number; isDone: (i: number) => boolean; onGo: (i: number) => void }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const outside = (e: Event) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    const escape = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [open])
  return <div className="lesson-steps" ref={ref}>
    <div className="step-bars" aria-hidden="true">{steps.map((_, i) => <span key={i} className={i === at ? 'active' : isDone(i) ? 'complete' : undefined} />)}</div>
    <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>Step {at + 1} of {steps.length}<ChevronDown size={15} /></button>
    {open && <ol className="step-list">
      {steps.map((s, i) => {
        const Icon = ICONS[s.kind]
        return <li key={i}><button type="button" aria-current={i === at ? 'step' : undefined} onClick={() => { setOpen(false); onGo(i) }}>
          {isDone(i) ? <Check size={16} className="ticked" /> : <Icon size={16} />}<span>{s.kind === 'intro' ? 'Introduction' : s.title}{isDone(i) && <span className="sr-only"> (done)</span>}</span>
        </button></li>
      })}
    </ol>}
  </div>
}

function End({ id, complete, note, todo, onGo }: { id: string; complete: boolean; note: ReactNode[]; todo: (readonly [Step, number])[]; onGo: (i: number) => void }) {
  const [p] = useProgress()
  if (!complete) return <section className="lesson-end">
    <h2>Nearly there</h2>
    <p className="lead">Finish what you skipped to complete the lesson.</p>
    <ul className="lesson-todo">
      {todo.map(([s, i]) => <li key={i}><button type="button" className="btn btn-ghost" onClick={() => onGo(i)}><span>{s.title}</span><ArrowRight size={17} /></button></li>)}
    </ul>
  </section>
  const next = nextAfter(p, id).item
  const projects = projectsFor(id).filter(x => x.id !== next?.id).slice(0, 3)
  return <section className="lesson-end">
    <span className="lesson-tick"><Check size={30} strokeWidth={3} /></span>
    <h2>Lesson complete</h2>
    {note.length > 0 && <div className="prose">{note}</div>}
    <NextUp after={id} />
    {projects.length > 0 && <div className="lesson-projects">
      <h3>Use it in a project</h3>
      <ul>{projects.map(x => <li key={x.id}><Link to={x.href}><CircuitBoard size={17} />{x.title}</Link></li>)}</ul>
    </div>}
  </section>
}
