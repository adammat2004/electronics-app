import { Link } from 'react-router-dom'
import { PathRow } from '../components/TrackParts'
import { FULL_COURSE, TRACKS, trackHref, trackStats } from '../content/tracks'

export default function Paths() {
  const [start, ...directions] = TRACKS
  const { lessons, projects } = trackStats(FULL_COURSE)
  return <div className="page paths-page">
    <div className="stack paths-intro">
      <h1>Choose your path</h1>
      <p className="lead">Everyone starts with Foundations. After that, pick a direction. Paths share courses, and a course you finish on one path is finished on all of them.</p>
    </div>
    <section className="paths-stage">
      <h2><span>1</span>Start here</h2>
      <div className="path-rows detailed"><PathRow track={start} detailed /></div>
    </section>
    <section className="paths-stage">
      <h2><span>2</span>Then pick a direction</h2>
      <div className="path-rows detailed">{directions.map(t => <PathRow key={t.id} track={t} detailed />)}</div>
    </section>
    <p className="paths-hint"><strong>Can’t choose?</strong> Foundations takes a while and fits every direction, so decide later. Or take <Link to={trackHref(FULL_COURSE)}>the full course</Link>: all {lessons} lessons and {projects} projects, in order.</p>
  </div>
}
