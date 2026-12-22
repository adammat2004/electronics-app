import { Link } from 'react-router-dom'
import { LEVELS, projectsFor } from '../content/path'
import { activeTrack, trackHref, unitOf } from '../content/tracks'
import { useProgress } from '../state/progress'

/** Where a lesson sits: its unit in the active path, or the level of the first project that uses it. */
export default function LevelEyebrow({ concept }: { concept: string }) {
  const [p] = useProgress()
  const track = activeTrack(p)
  const unit = unitOf(track, concept)
  if (unit) return <Link to={trackHref(track)} className="eyebrow">Unit {unit.n} · {unit.unit.title}</Link>
  const first = projectsFor(concept)[0]
  const level = LEVELS.find(l => l.n === first?.level)
  return <Link to="/paths/full-course" className="eyebrow">{level ? `Level ${level.n} · ${level.name}` : 'Lesson'}</Link>
}
