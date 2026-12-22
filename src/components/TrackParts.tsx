import { ArrowRight, BookOpen, Bot, Check, ChevronRight, CircuitBoard, Clock3, CodeXml, Cpu, Layers3, Wifi, Wrench, Zap } from 'lucide-react'
import { Link } from 'react-router-dom'
import { TRACKS, itemsProgress, trackHref, trackItems, trackStats, type Track, type TrackIcon, type TrackItem } from '../content/tracks'
import { projectProgress } from '../content/path'
import { useProgress } from '../state/progress'

const ICONS: Record<TrackIcon, typeof Zap> = { wrench: Wrench, zap: Zap, cpu: Cpu, bot: Bot, wifi: Wifi, layers: Layers3, code: CodeXml }
export function TrackGlyph({ icon, size = 20 }: { icon: TrackIcon; size?: number }) {
  const Icon = ICONS[icon]
  return <Icon size={size} />
}

export function TrackCard({ track, wide }: { track: Track; wide?: boolean }) {
  const [p] = useProgress()
  const { lessons, projects, hours } = trackStats(track)
  const { pct, complete } = itemsProgress(trackItems(track), p)
  const active = p.track === track.id
  return <article className={`track-card card${active ? ' active' : ''}${wide ? ' wide' : ''}`}>
    <Link to={trackHref(track)}>
      <div className={`cover ${track.art}`}><img src={`/art/${track.image}.webp`} alt="" loading="lazy" /><span className="track-glyph"><TrackGlyph icon={track.icon} /></span></div>
      <div className="track-copy">
        <span className="track-kicker">{active ? 'Your path' : track.difficulty}</span>
        <h3>{track.title}</h3>
        <p>{track.tagline}</p>
        {pct > 0 && <div className="track-bar"><div className="bar"><span style={{ width: `${pct}%` }} /></div><span>{complete ? 'Complete' : `${pct}%`}</span></div>}
        <div className="card-bottom"><span><BookOpen />{lessons} lessons</span><span><CircuitBoard />{projects} projects</span><span><Clock3 />{hours} h</span></div>
      </div>
    </Link>
  </article>
}

/** Every path, with the beginners' coding path across the top. */
export function TrackGrid() {
  return <div className="track-grid">{TRACKS.map(t => <TrackCard key={t.id} track={t} wide={t.id === 'learn-to-code'} />)}</div>
}

/** One lesson or project in a path. Opening it makes the path the active one. */
export function TrackRow({ item: x, track, next }: { item: TrackItem; track: Track; next?: boolean }) {
  const [p, update] = useProgress()
  const done = !!p.done[x.id]
  const state = x.kind === 'project' ? projectProgress(x.item, p) : null
  return <Link to={x.item.href} className={`track-row ${x.kind}${next ? ' next' : ''}`} onClick={() => update(s => ({ ...s, track: track.id }))}>
    {x.kind === 'project' ? <span className={`cover ${x.item.art}`}><img src={`/art/${x.id}.webp`} alt="" loading="lazy" /></span>
      : <span className="topic-icon"><BookOpen /></span>}
    <span className="track-row-copy">
      <span className="track-kind">{x.kind === 'project' ? 'Project' : 'Lesson'} · {x.item.minutes} min{state?.started && ` · Step ${state.step + 1} of ${x.kind === 'project' ? x.item.steps : ''}`}</span>
      <strong>{x.item.title}</strong>
      <span className="track-row-blurb">{x.item.blurb}</span>
    </span>
    {done ? <span className="finished"><Check size={17} /><span>Complete</span></span> : next ? <span className="next-pill">Up next <ArrowRight size={14} /></span> : <ChevronRight size={18} />}
  </Link>
}
