import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BookOpen, Check, ChevronDown, ChevronRight } from 'lucide-react'
import { COURSE, LEVELS, levelProgress, pathProgress, projectProgress, recommendation, relatedConcepts } from '../content/path'
import { useProgress } from '../state/progress'

export default function Path() {
  const [p] = useProgress()
  const { current, finished, pct, steps, totalSteps } = pathProgress(p)
  const next = recommendation(p)
  const [open, setOpen] = useState<Record<number, boolean>>(() => ({
    [current.n]: true, ...(next && { [next.level]: true }),
  }))
  return (
    <div className="page course-page">
      <aside className="course-aside stack">
        <h1>Learning path</h1>
        <p className="lead">Start with a blinking light and work up to computer vision. Choose any project and open the linked lessons as you need them.</p>
        <div className="card stack path-progress">
          {next && <Link to={next.href} className={`cover ${next.art}`} aria-label={next.title}><img src={`/art/${next.id}.webp`} alt="" /></Link>}
          <div className="path-count"><strong>{finished} of {COURSE.length} projects</strong><span>{pct}%</span></div>
          <div className="bar"><span style={{ width: `${pct}%` }} /></div>
          <p>{steps} of {totalSteps} steps checked</p>
          {next && <strong className="path-next">{next.title}</strong>}
          <Link className="btn btn-primary" to={next?.href ?? '/workbench'}>
            {!next ? 'Free build' : projectProgress(next, p).started ? 'Resume project' : 'Start project'} <ArrowRight size={17} />
          </Link>
        </div>
      </aside>

      <div className="course-list stack">
        {LEVELS.map(level => {
          const { total, finished } = levelProgress(level, p.done)
          const isOpen = !!open[level.n]
          const done = total === finished
          return (
            <section key={level.n} className={`card course-level${level === current && !done ? ' current' : ''}`}>
              <h2><button type="button" className="level-button" aria-expanded={isOpen}
                onClick={() => setOpen({ ...open, [level.n]: !isOpen })}>
                <span className="level-number">{done ? <Check /> : level.n}</span>
                <span className="level-description">
                  <strong>{level.name}</strong>
                  <span>{level.summary}</span>
                </span>
                <span className="level-status">{done ? 'Complete' : `${finished} / ${total}`}</span>
                <ChevronDown size={18} />
              </button></h2>
              {isOpen && level.projects.map(project => {
                const state = projectProgress(project, p)
                return <div key={project.id} className="path-item">
                  <Link to={project.href}>
                    <span className={`cover ${project.art}`}><img src={`/art/${project.id}.webp`} alt="" /></span>
                    <span className="path-title"><strong>{project.title}</strong>
                      <small>{project.platform} · {project.minutes} min · {state.started ? `Step ${state.step + 1} of ${project.steps}` : `${project.steps} steps`}</small>
                    </span>
                    <span className="path-description">{project.blurb}</span>
                    {state.done ? <span className="finished"><Check size={17} />Complete</span> : <ChevronRight size={18} />}
                  </Link>
                  <div className="path-concepts">
                    {relatedConcepts(project).map(c => <Link key={c.id} to={c.href}>
                      {p.done[c.id] ? <Check size={14} /> : <BookOpen size={14} />}{c.title}
                    </Link>)}
                  </div>
                </div>
              })}
            </section>
          )
        })}
      </div>
    </div>
  )
}
