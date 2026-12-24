import { type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BookOpen, Check, ChevronRight, CircuitBoard, Clock3 } from 'lucide-react'
import { CONCEPTS, projectProgress, projectsFor, relatedConcepts, type Concept } from '../content/path'
import { activeTrack, trackHref, unitOf } from '../content/tracks'
import { PlatformIcon } from './ProjectCard'
import { useProgress } from '../state/progress'

export default function LessonSpace({ concept, children }: { concept: Concept; children: ReactNode }) {
  const [p] = useProgress()
  const projects = projectsFor(concept.id)
  const active = projects.find(project => project.id === p.lastProject)
  const project = active ?? projects.find(item => !p.done[item.id]) ?? projects[0]
  const { step, started, done } = projectProgress(project, p)
  const action = active && !done ? 'Return to' : done ? 'Review' : 'Apply this in'
  const track = activeTrack(p)
  const unit = unitOf(track, concept.id)
  const otherLessons = relatedConcepts(project).filter(c => c.id !== concept.id)

  return (
    <div className="lesson-space">
      <nav className="lesson-index" aria-label="All lessons">
        <h2>All lessons</h2>
        {CONCEPTS.map((c, i) => <Link key={c.id} to={c.href} aria-current={c.id === concept.id ? 'page' : undefined}>
          {p.done[c.id] ? <Check size={16} /> : <span>{i + 1}</span>}{c.title}
        </Link>)}
      </nav>
      <div className="lesson-content">
        <div className="lesson-mobile-return">
          <Link to={project.href}><CircuitBoard size={17} /> {action} {project.title}<ArrowRight size={16} /></Link>
        </div>
        {children}
      </div>
      <aside className="lesson-practice">
        {unit && <nav className="card lesson-unit" aria-label={`Unit ${unit.n}`}>
          <h3><Link to={trackHref(track)}>{track!.title}</Link>Unit {unit.n}: {unit.unit.title}</h3>
          {unit.unit.items.map(x => <Link key={x.id} to={x.item.href} className={p.done[x.id] ? 'done' : undefined} aria-current={x.id === concept.id ? 'page' : undefined}>
            {p.done[x.id] ? <Check size={16} /> : x.kind === 'project' ? <CircuitBoard size={16} /> : <BookOpen size={16} />}{x.item.title}
          </Link>)}
        </nav>}
        <div className="card lesson-application">
          <div className={`cover ${project.art}`}><img src={`/art/${project.id}.webp`} alt="" /></div>
          <div className="stack">
            <span className="eyebrow">{done ? 'Completed project' : started ? `Project · Step ${step + 1} of ${project.steps}` : 'Put it into practice'}</span>
            <h2>{project.title}</h2>
            <p>{project.blurb}</p>
            <div className="card-bottom"><span><PlatformIcon platform={project.platform} />{project.platform}</span><span><Clock3 />{project.minutes} min</span></div>
            <Link to={project.href} className="btn btn-primary" aria-label={`${action} ${project.title}`}>
              {done ? 'Review project' : started ? 'Return to project' : 'Start project'} <ArrowRight size={16} />
            </Link>
          </div>
        </div>
        {!unit && <section className="card related-lessons">
          <h3>Also in this project</h3>
          {otherLessons.map(c => <Link to={c.href} key={c.id}>
            {p.done[c.id] ? <Check size={16} /> : <BookOpen size={16} />}{c.title}<ChevronRight size={15} />
          </Link>)}
          <Link to="/theory" className="text-link">All lessons <ArrowRight size={15} /></Link>
        </section>}
        {!unit && projects.length > 1 && <section className="card related-lessons">
          <h3>More ways to practise</h3>
          {projects.filter(x => x.id !== project.id).map(item => <Link to={item.href} key={item.id}>
            <CircuitBoard size={16} />{item.title}<ChevronRight size={15} />
          </Link>)}
        </section>}
      </aside>
    </div>
  )
}
