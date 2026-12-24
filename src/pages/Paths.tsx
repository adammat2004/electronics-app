import { PathRows } from '../components/TrackParts'

export default function Paths() {
  return <div className="page paths-page">
    <div className="stack paths-intro">
      <h1>Choose your path</h1>
      <p className="lead">Pick a direction and follow it from the first circuit to real projects. Each path mixes theory with hands-on builds. Paths share lessons, so what you finish in one counts in the others.</p>
    </div>
    <PathRows detailed />
    <p className="paths-hint"><strong>Not sure where to start?</strong> If you’ve never programmed, take Learn to code. If you’d rather build circuits first, Electronics technician is the gentlest.</p>
  </div>
}
