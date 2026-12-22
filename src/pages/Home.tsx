import { ArrowRight, BookOpen, Check, ChevronRight, CircuitBoard, Clock3, Cpu, Layers3, Zap } from 'lucide-react'
import { Link } from 'react-router-dom'
import { CONCEPTS, COURSE, pathProgress, projectById, projectProgress, recommendation, relatedConcepts } from '../content/path'
import { TRACKS, activeTrack, itemsProgress, nextInTrack, trackHref, trackItems, unitOf, type Track, type TrackItem } from '../content/tracks'
import { useProgress } from '../state/progress'
import ModeToggle from '../components/ModeToggle'
import ProjectCard, { DifficultyIcon } from '../components/ProjectCard'
import { TrackCard, TrackRow } from '../components/TrackParts'

function ProgressPanel({ track, next }: { track?: Track; next?: TrackItem }) {
  const [p] = useProgress()
  const course = pathProgress(p)
  const mine = track && itemsProgress(trackItems(track), p)
  const unit = next && unitOf(track, next.id)
  const pct = mine?.pct ?? course.pct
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
          <span>{!track ? 'All lessons and projects' : unit ? `Unit ${unit.n} of ${track.units.length}` : 'Path complete'}</span>
          <h3>{!track ? 'No path chosen yet' : track.title}</h3>
        </div>
      </div>
      <div className="progress-numbers">
        <Link to="/projects"><Layers3 size={17} />Projects completed <strong>{course.finished} <span>/ {COURSE.length}</span></strong></Link>
        <Link to="/theory"><BookOpen size={17} />Theory lessons <strong>{course.concepts} <span>/ {CONCEPTS.length}</span></strong></Link>
      </div>
      <Link to={trackHref(track)} className="text-link">{track ? 'View your path' : 'Choose a path'} <ArrowRight /></Link>
    </section>
  )
}

/** What the big panel offers: the next thing in the chosen path, or the next project overall. */
function Spotlight({ track, next }: { track?: Track; next?: TrackItem }) {
  const [p] = useProgress()
  const project = next?.kind === 'project' ? next.item : undefined
  const lesson = next?.kind === 'lesson' ? next.item : undefined
  const { started, step } = project ? projectProgress(project, p) : { started: false, step: 0 }
  const first = !track && project === COURSE[0] && !started
  const title = next?.item.title ?? 'Your own circuit'
  const href = next?.item.href ?? '/workbench'
  const unit = next && unitOf(track, next.id)
  // A lesson borrows the picture of the project it leads into.
  const image = project?.id ?? unit?.unit.items.find(x => x.kind === 'project' && !p.done[x.id])?.id ?? track?.image ?? 'scope'
  return <section className={`spotlight${title.length > 19 ? ' long-title' : ''}`}>
    <div className="spotlight-copy">
      <span className="spotlight-label"><Zap size={15} fill="currentColor" />
        {!next ? 'Path complete' : started ? `Continue project · Step ${step + 1} of ${project!.steps}` : first ? 'Start here' : unit ? `Up next · Unit ${unit.n}` : 'Up next'}
      </span>
      <h2>{title}</h2>
      <p>{!next ? 'You’ve finished everything here. Start with a blank breadboard and design a circuit from scratch, or pick another path.'
        : first && p.mode === 'build' ? 'Grab an Arduino Uno and a breadboard. Wire up a real LED and program it to blink.' : next.item.blurb}</p>
      {next && <div className="spotlight-meta">
        {project ? <><span><DifficultyIcon level={project.difficulty} />{project.difficulty}</span><i /></> : <><span><BookOpen />Lesson</span><i /></>}
        <span><Clock3 />{next.item.minutes} min</span>
        {project && <><i /><span>{project.platform === 'Circuits' ? <CircuitBoard /> : <Cpu />}{project.platform}</span></>}
      </div>}
      <Link to={href} className="btn btn-primary">{!next ? 'Open workbench' : lesson ? 'Start lesson' : started ? 'Resume project' : 'Start project'} <ArrowRight size={18} /></Link>
    </div>
    <Link className="spotlight-art" tabIndex={-1} aria-hidden="true" to={href}>
      <img src={`/art/${image}.webp`} fetchPriority="high" alt="" />
    </Link>
  </section>
}

export default function Home() {
  const [p] = useProgress()
  const track = activeTrack(p)
  const suggested = recommendation(p)
  const next: TrackItem | undefined = track ? nextInTrack(track, p) : suggested && { kind: 'project', id: suggested.id, item: suggested }
  const project = next?.kind === 'project' ? next.item : undefined
  const upcoming = track ? trackItems(track).filter(x => !p.done[x.id] && x.id !== next?.id).slice(0, 4) : []
  const projects = ['traffic-light', 'pi-blink', 'power-supply', 'servo-dial', 'vision-tracker', 'fault-finder', 'weather', 'night-light', 'reaction-timer']
    .filter(id => id !== next?.id).slice(0, 6).map(id => projectById(id)!)
  const concepts = project ? relatedConcepts(project).slice(0, 3) : CONCEPTS.slice(0, 3)
  return (
    <div className="page dashboard">
      <div className="page-heading">
        <h1>{p.name ? `Welcome, ${p.name}` : 'My dashboard'}</h1>
        <ModeToggle />
      </div>
      <div className="dashboard-top">
        <Spotlight track={track} next={next} />
        <ProgressPanel track={track} next={next} />
      </div>

      {track ? upcoming.length > 0 && <section className="dashboard-section">
        <div className="section-head">
          <h2>Coming up in {track.title}</h2>
          <Link to={trackHref(track)} className="text-link">View your path <ArrowRight /></Link>
        </div>
        <div className="card upcoming">{upcoming.map(x => <TrackRow key={x.id} item={x} track={track} />)}</div>
      </section> : <section className="dashboard-section">
        <div className="section-head">
          <h2>Choose a path</h2>
          <Link to="/paths" className="text-link">Compare all paths <ArrowRight /></Link>
        </div>
        <div className="track-grid">{TRACKS.map(t => <TrackCard key={t.id} track={t} />)}</div>
      </section>}

      <section className="dashboard-section">
        <div className="section-head">
          <h2>Explore projects</h2>
          <Link to="/projects" className="text-link">View all projects <ArrowRight /></Link>
        </div>
        <div className="project-grid">
          {projects.map(item => <ProjectCard key={item.id} project={item} />)}
        </div>
      </section>

      {!track && <section className="dashboard-section">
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
      </section>}
    </div>
  )
}
