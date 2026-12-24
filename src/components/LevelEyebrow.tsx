import { Link } from 'react-router-dom'
import { FULL_COURSE, activeTrack, placeOf, trackHref } from '../content/tracks'
import { useProgress } from '../state/progress'

/** Where a lesson is taught: its course and unit. */
export default function LevelEyebrow({ concept }: { concept: string }) {
  const [p] = useProgress()
  const track = activeTrack(p)
  const { course, unit } = placeOf(FULL_COURSE, concept)!
  return <Link to={trackHref(track && placeOf(track, concept) ? track : FULL_COURSE)} className="eyebrow">{course.title} · {unit.title}</Link>
}
