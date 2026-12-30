import { ArrowRight, ArrowUpRight, BookOpen, Check, ChevronRight, CircuitBoard } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { CONCEPTS, COURSE, pathProgress, projectById, projectProgress, recommendation, relatedConcepts } from '../content/path'
import { activeTrack, itemsProgress, nextInTrack, trackHref, trackItems, placeOf, type Track, type TrackItem } from '../content/tracks'
import { useProgress } from '../state/progress'
import Cover from '../components/Cover'
import ModeToggle from '../components/ModeToggle'
import ProjectCard from '../components/ProjectCard'
import { PathRows, TrackRow } from '../components/TrackParts'

function Count({ icon, label, done, total, href }: { icon: ReactNode; label: string; done: number; total: number; href: string }) {
  return <Link to={href} className="progress-count">
    {icon}
    <span className="progress-label">{label}: <strong>{done}</strong> / {total}</span>
    <span className="bar"><span style={{ width: `${done / total * 100}%` }} /></span>
  </Link>
}

function ProgressStrip() {
  const [p] = useProgress()
  const course = pathProgress(p)
  return <section className="progress-strip">
    <h1>Your learning progress</h1>
    <Count icon={<CircuitBoard />} label="Projects" done={course.finished} total={COURSE.length} href="/projects" />
    <Count icon={<BookOpen />} label="Theory lessons" done={course.concepts} total={CONCEPTS.length} href="/theory" />
  </section>
}

/** What the big panel offers: the next thing in the chosen path, or the next project overall. */
function Spotlight({ track, next }: { track?: Track; next?: TrackItem }) {
  const [p] = useProgress()
  const project = next?.kind === 'project' ? next.item : undefined
  const { started, step } = project ? projectProgress(project, p) : { started: false, step: 0 }
  const first = !track && project === COURSE[0] && !started
  const title = next?.item.title ?? 'Your own circuit'
  const href = next?.item.href ?? '/workbench'
  const place = next && placeOf(track, next.id)
  // A lesson borrows the picture of the project it leads into.
  const image = project?.id ?? place?.unit.items.find(x => x.kind === 'project' && !p.done[x.id])?.id ?? track?.image ?? 'scope'
  const facts = !next ? [] : project
    ? [started && `Step ${step + 1} of ${project.steps}`, `${project.minutes} min`, project.difficulty].filter(Boolean)
    : ['Lesson', `${next.item.minutes} min`, place?.course.title].filter(Boolean)
  return <section className={`spotlight${title.length > 19 ? ' long-title' : ''}`}>
    <Link className="spotlight-art" tabIndex={-1} aria-hidden="true" to={href}>
      {!next ? <img className="photo" src="/photos/workbench.webp" alt="" /> : image === 'flashlight' ? <img className="photo" src="/photos/hero-flashlight.webp" alt="" fetchPriority="high" /> : <Cover id={image} eager />}
    </Link>
    <div className="spotlight-copy">
      <span className="eyebrow">{!next ? 'Path complete' : started ? 'Resume project' : first ? 'Start here' : 'Up next'}</span>
      <h2>{title}</h2>
      {facts.length > 0 && <div className="spotlight-meta">{facts.map((fact, i) => <span key={i}>{fact}</span>)}</div>}
      <p>{!next ? 'You’ve finished everything here. Start with a blank breadboard and design a circuit from scratch, or pick another path.'
        : first && p.mode === 'build' ? 'Grab an Arduino Uno and a breadboard. Wire up a real LED and program it to blink.' : next.item.blurb}</p>
      <div className="spotlight-actions">
        <Link to={href} className="btn btn-primary">{!next ? 'Open workbench' : !project ? 'Start lesson' : started ? 'Resume project' : 'Start project'} <ArrowRight size={20} /></Link>
        <ModeToggle />
      </div>
    </div>
  </section>
}

function WorkbenchPromo() {
  return <aside className="workbench-promo">
    <img src="/photos/workbench.webp" alt="" />
    <span className="eyebrow">Workbench</span>
    <h2>Build, test and explore</h2>
    <p>Wire up any circuit you like and measure it, with nothing to break.</p>
    <Link to="/workbench" className="btn btn-outline">Open workbench <ArrowUpRight size={20} /></Link>
  </aside>
}

export default function Home() {
  const [p] = useProgress()
  const track = activeTrack(p)
  const suggested = recommendation(p)
  const next: TrackItem | undefined = track ? nextInTrack(track, p) : suggested && { kind: 'project', id: suggested.id, item: suggested }
  const project = next?.kind === 'project' ? next.item : undefined
  const mine = track && itemsProgress(trackItems(track), p)
  const choosing = !track || !next
  const upcoming = track ? trackItems(track).filter(x => !p.done[x.id] && x.id !== next?.id).slice(0, 6) : []
  const projects = ['traffic-light', 'guessing-game', 'rover', 'power-supply', 'pi-blink', 'circuit-board', 'servo-dial', 'vision-tracker', 'fault-finder', 'weather', 'night-light', 'reaction-timer']
    .filter(id => id !== next?.id).slice(0, 6).map(id => projectById(id)!)
  const concepts = project ? relatedConcepts(project).slice(0, 3) : CONCEPTS.slice(0, 3)
  return (
    <div className="page dashboard">
      <ProgressStrip />
      <Spotlight track={track} next={next} />

      <div className="dashboard-paths">
        <section className="dashboard-section">
          <div className="section-head ruled">
            <h2>{!choosing ? `Coming up in ${track.title}` : track ? 'Pick your next direction' : 'Choose a learning path'}</h2>
            <Link to={trackHref(choosing ? undefined : track)} className="text-link">{choosing ? 'Compare paths' : 'View your path'} <ArrowRight /></Link>
          </div>
          {choosing ? <PathRows /> : <>
            <div className="path-summary"><span>{mine!.done} of {mine!.total} finished</span><div className="bar"><span style={{ width: `${mine!.pct}%` }} /></div></div>
            {upcoming.length > 0 && <div className="upcoming">{upcoming.map(x => <TrackRow key={x.id} item={x} track={track} />)}</div>}
          </>}
        </section>
        <WorkbenchPromo />
      </div>

      <section className="dashboard-section">
        <div className="section-head ruled">
          <h2>Explore projects</h2>
          <Link to="/projects" className="text-link">View all projects <ArrowRight /></Link>
        </div>
        <div className="project-grid">
          {projects.map(item => <ProjectCard key={item.id} project={item} />)}
        </div>
      </section>

      {!track && <section className="dashboard-section">
        <div className="section-head ruled">
          <h2>{project ? `Concepts for ${project.title}` : 'Review the basics'}</h2>
          <Link to="/theory" className="text-link">All lessons <ArrowRight /></Link>
        </div>
        <div className="quick-concepts">
          {concepts.map(c => (
            <Link to={c.href} key={c.id}>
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
