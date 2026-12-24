import { ArrowRight, BookOpen, Check, ChevronRight, CircuitBoard, Clock3 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { TRACKS, itemsProgress, trackHref, trackItems, trackStats, type Track, type TrackItem } from '../content/tracks'
import { projectProgress } from '../content/path'
import Cover from './Cover'
import { useProgress } from '../state/progress'

/** A path as a row: photo, what it leads to, and an arrow. `detailed` adds its size and your progress. */
function PathRow({ track, detailed }: { track: Track; detailed?: boolean }) {
  const [p] = useProgress()
  const { lessons, projects, hours } = trackStats(track)
  const { pct, complete } = itemsProgress(trackItems(track), p)
  const active = p.track === track.id
  return <article className="path-row">
    <Link to={trackHref(track)}>
      <img src={`/photos/${track.id}.webp`} alt="" />
      <div className="path-copy">
        <h3>{track.title}</h3>
        <p>{track.tagline}</p>
        {detailed && <div className="card-bottom"><span>{track.difficulty}</span><span><BookOpen />{lessons} lessons</span><span><CircuitBoard />{projects} projects</span><span><Clock3 />{hours} h</span></div>}
      </div>
      {detailed && (pct > 0 || active) && <div className="path-progress">
        <span>{complete ? 'Complete' : active ? `Your path · ${pct}%` : `${pct}% done`}</span>
        <div className="bar"><span style={{ width: `${pct}%` }} /></div>
      </div>}
      <ArrowRight className="path-arrow" />
    </Link>
  </article>
}

export function PathRows({ detailed }: { detailed?: boolean }) {
  return <div className={`path-rows${detailed ? ' detailed' : ''}`}>
    {TRACKS.map(t => <PathRow key={t.id} track={t} detailed={detailed} />)}
    {!detailed && <div className="path-row"><Link to="/paths" className="path-compare"><div className="path-copy"><h3>Not sure yet?</h3><p>Compare what each path covers and how long it takes.</p></div><ArrowRight className="path-arrow" /></Link></div>}
  </div>
}

/** One lesson or project in a path. Opening it makes the path the active one. */
export function TrackRow({ item: x, track, next }: { item: TrackItem; track: Track; next?: boolean }) {
  const [p, update] = useProgress()
  const done = !!p.done[x.id]
  const state = x.kind === 'project' ? projectProgress(x.item, p) : null
  return <Link to={x.item.href} className={`track-row ${x.kind}${next ? ' next' : ''}`} onClick={() => update(s => ({ ...s, track: track.id }))}>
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
