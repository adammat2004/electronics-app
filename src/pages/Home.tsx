import { ArrowRight, BookOpen, Check, ChevronRight, CircuitBoard, Clock3, Cpu, Layers3, Zap } from 'lucide-react'
import { Link } from 'react-router-dom'
import { CONCEPTS, COURSE, LEVELS, pathProgress, projectById, projectProgress, recommendation, relatedConcepts } from '../content/path'
import { useProgress } from '../state/progress'
import ModeToggle from '../components/ModeToggle'
import ProjectCard, { DifficultyIcon } from '../components/ProjectCard'

function ProgressPanel() {
  const [p] = useProgress()
  const { finished, concepts, pct, current, complete } = pathProgress(p)
  return (
    <section className="card progress-panel">
      <h2>Your progress</h2>
      <div className="progress-overview">
        <div className="progress-circle">
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <circle cx="50" cy="50" r="44" />
            <circle cx="50" cy="50" r="44" pathLength={100} strokeDasharray={`${pct} 100`} />
          </svg>
          <strong>{pct}%</strong>
        </div>
        <div>
          <span>{complete ? 'Path complete' : `Level ${current.n} of ${LEVELS.length}`}</span>
          <h3>{complete ? 'All projects finished' : current.name}</h3>
        </div>
      </div>
      <div className="progress-numbers">
        <Link to="/projects"><Layers3 size={17} />Projects completed <strong>{finished} <span>/ {COURSE.length}</span></strong></Link>
        <Link to="/theory"><BookOpen size={17} />Theory lessons <strong>{concepts} <span>/ {CONCEPTS.length}</span></strong></Link>
      </div>
      <Link to="/path" className="text-link">View learning path <ArrowRight /></Link>
    </section>
  )
}

export default function Home() {
  const [p] = useProgress()
  const project = recommendation(p)
  const { started, step } = project ? projectProgress(project, p) : { started: false, step: 0 }
  const projects = ['traffic-light', 'pi-blink', 'servo-dial', 'vision-tracker', 'weather', 'night-light', 'active-filter', 'reaction-timer']
    .filter(id => id !== project?.id).slice(0, 6).map(id => projectById(id)!)
  const title = project?.title ?? 'Your own circuit'
  const first = project === COURSE[0] && !started
  const concepts = project ? relatedConcepts(project) : CONCEPTS.slice(0, 3)
  const destination = project?.href ?? '/workbench'
  return (
    <div className="page dashboard">
      <div className="page-heading">
        <h1>{p.name ? `Welcome, ${p.name}` : 'My dashboard'}</h1>
        <ModeToggle />
      </div>
      <div className="dashboard-top">
        <section className={`spotlight${title.length > 19 ? ' long-title' : ''}`}>
          <div className="spotlight-copy">
            <span className="spotlight-label"><Zap size={15} fill="currentColor" />
              {!project ? 'Path complete' : started ? `Continue project · Step ${step + 1} of ${project.steps}` : first ? 'Start here' : 'Up next'}
            </span>
            <h2>{title}</h2>
            <p>{!project ? 'You’ve finished the learning path. Start with a blank breadboard and design a circuit from scratch.'
              : first && p.mode === 'build' ? 'Grab an Arduino Uno and a breadboard. Wire up a real LED and program it to blink.' : project.blurb}</p>
            {project && <div className="spotlight-meta">
              <span><DifficultyIcon level={project.difficulty} />{project.difficulty}</span><i />
              <span><Clock3 />{project.minutes} min</span><i />
              <span>{project.platform === 'Circuits' ? <CircuitBoard /> : <Cpu />}{project.platform}</span>
            </div>}
            <Link to={destination} className="btn btn-primary">{!project ? 'Open workbench' : started ? 'Resume project' : 'Start project'} <ArrowRight size={18} /></Link>
          </div>
          <Link className="spotlight-art" tabIndex={-1} aria-hidden="true" to={destination}>
            <img src={`/art/${project?.id ?? 'scope'}.webp`} fetchPriority="high" alt="" />
          </Link>
        </section>
        <ProgressPanel />
      </div>

      <section className="dashboard-section">
        <div className="section-head">
          <h2>Explore projects</h2>
          <Link to="/projects" className="text-link">View all projects <ArrowRight /></Link>
        </div>
        <div className="project-grid">
          {projects.map(item => <ProjectCard key={item.id} project={item} />)}
        </div>
      </section>

      <section className="dashboard-section">
        <div className="section-head">
          <h2>{project ? `Concepts for ${project.title}` : 'Review the basics'}</h2>
          <Link to="/theory" className="text-link">All lessons <ArrowRight /></Link>
        </div>
        <div className="quick-concepts">
          {concepts.map(c => (
            <Link to={c.href} key={c.id} className="card">
              <span className="topic-icon">{p.done[c.id] ? <Check /> : <BookOpen />}</span>
              <span><strong>{c.title}</strong><small>{c.minutes} min · {p.done[c.id] ? 'Complete' : 'Interactive lesson'}</small></span>
              <ChevronRight size={17} />
            </Link>
          ))}
        </div>
      </section>
    </div>
  )
}
