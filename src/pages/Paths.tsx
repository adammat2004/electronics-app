import { TRACKS } from '../content/tracks'
import { TrackCard } from '../components/TrackParts'

export default function Paths() {
  return <div className="page paths-page">
    <div className="stack paths-intro">
      <h1>Choose your path</h1>
      <p className="lead">Pick a direction and follow it from the first circuit to real projects. Each path mixes theory with hands-on builds. Paths share lessons, so what you finish in one counts in the others.</p>
    </div>
    <div className="track-grid">{TRACKS.map(t => <TrackCard key={t.id} track={t} />)}</div>
    <p className="card paths-hint"><strong>Not sure where to start?</strong> Electronics technician is the gentlest, and most of its first unit counts towards every other path.</p>
  </div>
}
