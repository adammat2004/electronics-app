import { Link } from 'react-router-dom'
import { isProject, nextAfter } from '../content/path'

/** A card pointing at the next lesson or project on the path. */
export default function NextUp({ after }: { after: string }) {
  const next = nextAfter(after)
  if (!next) {
    return (
      <Link to="/workbench" className="card next-up">
        <span className="eyebrow">You’ve reached the end of the path</span>
        <strong>Try a free build on the Workbench</strong>
        <span className="muted">Every part you’ve met is in the palette. Make something of your own.</span>
      </Link>
    )
  }
  return (
    <Link to={next.href!} className="card next-up">
      <span className="eyebrow">Up next · Level {next.level.n} · {isProject(next) ? 'Project' : 'Lesson'}</span>
      <strong>{next.title} →</strong>
      {next.blurb && <span className="muted">{next.blurb}</span>}
    </Link>
  )
}
