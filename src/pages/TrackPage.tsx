import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowRight, Check, ChevronDown } from 'lucide-react'
import { FULL_COURSE, activeTrack, courseItems, courseStats, itemsProgress, nextInTrack, placeOf, trackById, trackItems, trackStats, tracksThrough, type Track } from '../content/tracks'
import Cover from '../components/Cover'
import { TrackRow } from '../components/TrackParts'
import { useProgress } from '../state/progress'

export default function TrackRoute() {
  const track = trackById(useParams().id)
  if (!track) return <div className="page narrow"><h1>Path not found</h1><Link to="/paths">See all paths</Link></div>
  return <TrackPage key={track.id} track={track} />
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

function TrackPage({ track }: { track: Track }) {
  const [p, update] = useProgress()
  const navigate = useNavigate()
  const { lessons, projects, hours } = trackStats(track)
  const { done, total, pct, complete } = itemsProgress(trackItems(track), p)
  const next = nextInTrack(track, p)
  const here = next && placeOf(track, next.id)
  // Only the course and unit in hand start open, so the page shows one clear next step.
  const [open, setOpen] = useState<Record<string, boolean>>(here ? { [here.course.id]: true, [here.unit.title]: true } : {})
  const toggle = (key: string) => setOpen({ ...open, [key]: !open[key] })
  const active = activeTrack(p) === track
  const go = () => {
    update(s => ({ ...s, track: track.id }))
    navigate(next?.item.href ?? '/workbench')
  }
  return <div className="page track-page">
    <section className="spotlight track-hero">
      <div className="spotlight-art" aria-hidden="true"><Cover id={track.image} eager /></div>
      <div className="spotlight-copy">
        <Link to="/paths" className="eyebrow">{track === FULL_COURSE || track.courses.length < 2 ? 'All paths' : 'Career path'}</Link>
        <h1>{track.title}</h1>
        <div className="spotlight-meta"><span>{lessons} lessons</span><span>{projects} projects</span><span>About {hours} hours</span></div>
        <p>{track.summary}</p>
        <div className="spotlight-actions"><button type="button" className="btn btn-primary" onClick={go}>{complete ? 'Open workbench' : done || (active && p.lastProject) ? 'Continue path' : 'Start path'} <ArrowRight size={20} /></button></div>
      </div>
    </section>

    <div className="track-body">
      <div className="unit-list">
        <h2 className="sr-only">Courses</h2>
        {track.courses.map((course, i) => {
          const items = courseItems(course)
          const state = itemsProgress(items, p)
          const size = courseStats(course)
          const shared = tracksThrough(course).length
          const single = track.courses.length === 1
          const isOpen = single || !!open[course.id]
          return <section key={course.id} className={`course-level${course === here?.course ? ' current' : ''}${state.complete ? ' complete' : ''}`}>
            {!single && <h3><button type="button" className="level-button" aria-expanded={isOpen} onClick={() => toggle(course.id)}>
              <span className="level-number">{state.complete ? <Check /> : i + 1}</span>
              <span className="level-description"><strong>{course.title}</strong><span>{course.summary}</span>
                <span className="unit-mix">{plural(size.lessons, 'lesson')} · {plural(size.projects, 'project')}{track !== FULL_COURSE && ` · ${shared > 1 ? `Shared with ${plural(shared - 1, 'other path')}` : 'Only on this path'}`}</span></span>
              <span className="level-status">{state.complete ? 'Complete' : `${state.done} / ${state.total}`}</span>
              <ChevronDown size={18} />
            </button></h3>}
            {isOpen && <div className="course-units">{course.units.map(unit => {
              const progress = itemsProgress(unit.items, p)
              const shown = !!open[unit.title]
              return <section key={unit.title} className={`course-unit${unit === here?.unit ? ' current' : ''}${progress.complete ? ' complete' : ''}`}>
                <h4><button type="button" aria-expanded={shown} onClick={() => toggle(unit.title)}>
                  <span className="unit-dot">{progress.complete && <Check size={13} strokeWidth={3} />}</span>
                  <span className="level-description"><strong>{unit.title}</strong><span>{unit.summary}</span></span>
                  <span className="level-status">{progress.complete ? 'Complete' : `${progress.done} / ${progress.total}`}</span>
                  <ChevronDown size={18} />
                </button></h4>
                {shown && <div className="track-rows">{unit.items.map(x => <TrackRow key={x.id} item={x} track={track} next={x.id === next?.id} />)}</div>}
              </section>
            })}</div>}
          </section>
        })}
      </div>
      <aside className="track-aside">
        <section className="card stack">
          <div className="path-count"><strong>{done} of {total} finished</strong><span>{pct}%</span></div>
          <div className="bar"><span style={{ width: `${pct}%` }} /></div>
          {!active && <button type="button" className="btn btn-ghost" onClick={() => update(s => ({ ...s, track: track.id }))}>Make this my path</button>}
          {active && <span className="active-note"><Check size={16} />This is your current path</span>}
        </section>
        <section className="card stack">
          <h2>What you’ll be able to do</h2>
          <ul className="outcomes">{track.outcomes.map(o => <li key={o}><Check size={17} />{o}</li>)}</ul>
        </section>
        <section className="card stack">
          <h2>What you need</h2>
          <p>Only a browser: every project runs in the simulator.</p>
          <p><strong>To build for real:</strong> {track.kit}</p>
        </section>
      </aside>
    </div>
  </div>
}
