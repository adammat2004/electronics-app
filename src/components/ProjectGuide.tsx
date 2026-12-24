import { ArrowLeft, ArrowRight, BookOpen, Check, ChevronDown, ChevronRight, LockKeyhole, Maximize2, Minimize2 } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { Link } from 'react-router-dom'
import { relatedConcepts, type CourseProject } from '../content/path'
import { activeTrack, trackHref, placeOf } from '../content/tracks'
import { useProgress } from '../state/progress'
import ModeToggle from './ModeToggle'
import { SaveProject } from './ProjectCard'

export function ProjectBar({ project, modes = true, children }: { project: CourseProject; modes?: boolean; children?: ReactNode }) {
  const [focus, setFocus] = useState(false)
  const [p] = useProgress()
  const track = activeTrack(p)
  const inTrack = !!placeOf(track, project.id)
  useEffect(() => {
    if (!focus) return
    const exit = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setFocus(false)
    }
    window.addEventListener('keydown', exit)
    return () => window.removeEventListener('keydown', exit)
  }, [focus])
  return (
    <div className="ide-bar">
      <div className="ide-title">
        {inTrack ? <Link to={trackHref(track)} className="track-crumb">{track!.title}</Link> : <Link to="/projects">Projects</Link>}<ChevronRight size={15} />
        <h1>{project.title}</h1>
        <SaveProject project={project} />
      </div>
      <div className="ide-actions">
        {modes && <ModeToggle label="Project mode" small />}
        {children}
        <button className="focus-workspace" type="button" aria-pressed={focus}
          title={focus ? 'Show navigation (Esc)' : 'Hide navigation'} aria-label="Focus workspace"
          onClick={() => { setFocus(!focus); window.scrollTo(0, 0) }}>
          {focus ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
        </button>
      </div>
    </div>
  )
}

export interface StepProps {
  step: number
  titles: string[]
  passed: boolean[]
  goTo: (i: number) => void
}

export function StepNav({ step, titles, passed, goTo }: StepProps) {
  const menu = useRef<HTMLDetailsElement>(null)
  const firstOpen = passed.indexOf(false)
  const move = (index: number) => {
    if (menu.current) menu.current.open = false
    goTo(index)
  }
  return (
    <details className="step-menu" ref={menu}>
      <summary>
        <span>Step {step + 1} of {titles.length}</span>
        <span>All steps <ChevronDown size={16} /></span>
        <span className="step-bars">{titles.map((title,i) =>
          <span key={title} className={passed[i] ? 'complete' : i === step ? 'active' : ''} />
        )}</span>
      </summary>
      <ol className="step-list">
        {titles.map((title, i) => {
          const locked = firstOpen !== -1 && i > firstOpen
          return (
            <li key={title}>
              <button type="button" onClick={() => move(i)} aria-current={i === step ? 'step' : undefined}
                className={passed[i] ? 'past' : undefined} disabled={locked} title={locked ? 'Complete the earlier tasks first' : undefined}>
                <span className="step-mark">{passed[i] ? <Check size={14} /> : locked ? <LockKeyhole size={12} /> : i + 1}</span> {title}
              </button>
            </li>
          )
        })}
      </ol>
    </details>
  )
}

export function StepActions({ step, passed, goTo, finish, done, children }: Omit<StepProps, 'titles'> & {
  done: boolean; finish: () => void; children?: ReactNode
}) {
  const last = step === passed.length - 1
  return <div className="step-actions">
    <button type="button" className="btn btn-ghost" onClick={() => goTo(step - 1)} disabled={step === 0} aria-label="Previous step"><ArrowLeft size={17} /> Back</button>
    {!passed[step] ? children : last && done ? <Link to="/path" className="btn btn-primary">Back to path <ArrowRight size={17} /></Link>
      : <button type="button" className="btn btn-primary" onClick={() => last ? finish() : goTo(step + 1)}>{last ? 'Finish project' : 'Next step'} <ArrowRight size={17} /></button>}
  </div>
}

export function ConceptLinks({ project }: { project: CourseProject }) {
  return <section className="related-lessons">
    <h3>Related lessons</h3>
    {relatedConcepts(project).map(c => <Link key={c.id} to={c.href} state={{ project: project.id }}><BookOpen size={16} />{c.title}<ChevronRight size={15} /></Link>)}
  </section>
}

type Section = [string, RefObject<HTMLElement | null>]

export function SectionLinks({ sections, children }: { sections: Section[]; children?: ReactNode }) {
  return <nav className="workshop-jump" aria-label="In this project">
    {sections.map(([label, ref]) => <button key={label} type="button" onClick={() => {
      ref.current?.focus({ preventScroll: true })
      ref.current?.scrollIntoView({ block: 'start' })
    }}>{label}</button>)}
    {children}
  </nav>
}
