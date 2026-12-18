import { Link } from 'react-router-dom'
import { LEVELS, projectsFor } from '../content/path'

/** "Level N · Name" for a lesson: the level of the first project that uses it. */
export default function LevelEyebrow({ concept }: { concept: string }) {
  const first = projectsFor(concept)[0]
  const level = LEVELS.find(l => l.n === first?.level)
  return <Link to="/path" className="eyebrow">{level ? `Level ${level.n} · ${level.name}` : 'Lesson'}</Link>
}
