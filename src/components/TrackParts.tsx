import { ArrowRight, BookOpen, Check, ChevronRight, CircuitBoard, Clock3 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { TRACKS, activeTrack, courseItems, itemsProgress, placeOf, trackHref, trackItems, trackStats, type Track, type TrackItem } from '../content/tracks'
import { projectProgress } from '../content/path'
import Cover from './Cover'
import { useProgress } from '../state/progress'

/** The courses a path goes through, ticked off as they're finished. */
function Route({ track }: { track: Track }) {
  const [p] = useProgress()
  if (track.courses.length < 2) return null
  return <ol className="path-route" aria-label="Courses on this path">{track.courses.map(c => {
    const { complete } = itemsProgress(courseItems(c), p)
    return <li key={c.id} className={complete ? 'complete' : undefined}>{complete && <Check size={14} strokeWidth={3} />}{c.title}{complete && <span className="sr-only"> (complete)</span>}</li>
  })}</ol>
}

/** A path as a row: photo, what it leads to, and an arrow. `detailed` adds its route, its size and your progress. */
export function PathRow({ track, detailed }: { track: Track; detailed?: boolean }) {
  const [p] = useProgress()
  const { lessons, projects, hours } = trackStats(track)
  const { pct, complete } = itemsProgress(trackItems(track), p)
  const active = activeTrack(p) === track
  return <article className="path-row">
    <Link to={trackHref(track)}>
      <img src={`/photos/${track.id}.webp`} alt="" />
      <div className="path-copy">
        <h3>{track.title}</h3>
        <p>{track.tagline}</p>
        {detailed && <Route track={track} />}
        {detailed && <div className="card-bottom"><span><BookOpen />{lessons} lessons</span><span><CircuitBoard />{projects} projects</span><span><Clock3 />{hours} h</span></div>}
      </div>
      {detailed && (pct > 0 || active) && <div className="path-progress">
        <span>{complete ? 'Complete' : active ? `Your path · ${pct}%` : `${pct}% done`}</span>
        <div className="bar"><span style={{ width: `${pct}%` }} /></div>
      </div>}
      <ArrowRight className="path-arrow" />
    </Link>
  </article>
}

export function PathRows() {
  return <div className="path-rows">{TRACKS.map(t => <PathRow key={t.id} track={t} />)}</div>
}

/** One lesson or project in a path. Opening it makes the path the active one, unless it's Foundations and the active path goes through that. */
export function TrackRow({ item: x, track, next }: { item: TrackItem; track: Track; next?: boolean }) {
  const [p, update] = useProgress()
  const done = !!p.done[x.id]
  const keep = track.id === 'foundations' && !!placeOf(activeTrack(p), x.id)
  const state = x.kind === 'project' ? projectProgress(x.item, p) : null
  return <Link to={x.item.href} className={`track-row ${x.kind}${next ? ' next' : ''}`} onClick={() => { if (!keep) update(s => ({ ...s, track: track.id })) }}>
    {x.kind === 'project' ? <Cover id={x.id} />
      : <span className="topic-icon"><BookOpen /></span>}
    <span className="track-row-copy">
      <span className="track-kind">{x.kind === 'project' ? 'Project' : 'Lesson'} · {x.item.minutes} min{state?.started && ` · Step ${state.step + 1} of ${x.kind === 'project' ? x.item.steps : ''}`}</span>
      <strong>{x.item.title}</strong>
      <span className="track-row-blurb">{x.item.blurb}</span>
    </span>
    {done ? <span className="finished"><Check size={17} /><span>Complete</span></span> : next ? <span className="next-pill">Up next <ArrowRight size={14} /></span> : <ChevronRight size={18} />}
  </Link>
}
