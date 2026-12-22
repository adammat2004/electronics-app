import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowRight, Check, ChevronDown, Clock3, BookOpen, CircuitBoard } from 'lucide-react'
import { itemsProgress, nextInTrack, trackById, trackItems, trackStats, unitOf, type Track } from '../content/tracks'
import { TrackGlyph, TrackRow } from '../components/TrackParts'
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
  const current = next && unitOf(track, next.id)!.n
  const [open, setOpen] = useState<Record<number, boolean>>({ [current ?? 1]: true })
  const active = p.track === track.id
  const go = () => {
    update(s => ({ ...s, track: track.id }))
    navigate(next?.item.href ?? '/workbench')
  }
  return <div className="page track-page">
    <section className="spotlight track-hero">
      <div className="spotlight-copy">
        <Link to="/paths" className="spotlight-label"><TrackGlyph icon={track.icon} size={16} />{track.id === 'full-course' || track.id === 'learn-to-code' ? 'All paths' : 'Career path'}</Link>
        <h1>{track.title}</h1>
        <p>{track.summary}</p>
        <div className="spotlight-meta"><span><BookOpen />{lessons} lessons</span><i /><span><CircuitBoard />{projects} projects</span><i /><span><Clock3 />About {hours} hours</span></div>
        <button type="button" className="btn btn-primary" onClick={go}>{complete ? 'Open workbench' : done || (active && p.lastProject) ? 'Continue path' : 'Start path'} <ArrowRight size={18} /></button>
      </div>
      <div className="spotlight-art" aria-hidden="true"><img src={`/art/${track.image}.webp`} alt="" /></div>
    </section>

    <div className="track-body">
      <div className="unit-list">
        <h2 className="sr-only">Units</h2>
        {track.units.map((unit, i) => {
          const n = i + 1
          const state = itemsProgress(unit.items, p)
          const isOpen = !!open[n]
          const labs = unit.items.filter(x => x.kind === 'project').length
          return <section key={unit.title} className={`card course-level${n === current ? ' current' : ''}${state.complete ? ' complete' : ''}`}>
            <h3><button type="button" className="level-button" aria-expanded={isOpen} onClick={() => setOpen({ ...open, [n]: !isOpen })}>
              <span className="level-number">{state.complete ? <Check /> : n}</span>
              <span className="level-description"><strong>{unit.title}</strong><span>{unit.summary}</span>
                <span className="unit-mix">{unit.items.length > labs && plural(unit.items.length - labs, 'lesson')}{unit.items.length > labs && labs > 0 && ' · '}{labs > 0 && plural(labs, 'project')}</span></span>
              <span className="level-status">{state.complete ? 'Complete' : `${state.done} / ${state.total}`}</span>
              <ChevronDown size={18} />
            </button></h3>
            {isOpen && <div className="track-rows">{unit.items.map(x => <TrackRow key={x.id} item={x} track={track} next={x.id === next?.id} />)}</div>}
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
