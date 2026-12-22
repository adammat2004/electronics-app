import { Link } from 'react-router-dom'
import { COURSE, projectsFor } from '../content/path'
import { activeTrack, nextInTrack, trackHref, unitOf } from '../content/tracks'
import { useProgress } from '../state/progress'

/** What to do after a lesson or project. Follows the active path when the item belongs to it. */
export default function NextUp({ after }: { after: string }) {
  const [p] = useProgress()
  const track = activeTrack(p)
  if (track && unitOf(track, after)) {
    const next = nextInTrack(track, p, after)
    return (
      <Link to={next?.item.href ?? trackHref()} className="card next-up">
        <span className="eyebrow">{next ? `Up next · ${next.kind}` : 'Path complete'}</span>
        <strong>{next?.item.title ?? `You finished ${track.title}`} →</strong>
        <span className="muted">{next?.item.blurb ?? 'Choose another path. Everything you’ve done already counts towards it.'}</span>
      </Link>
    )
  }
  const index = COURSE.findIndex(project => project.id === after)
  const related = projectsFor(after)
  const next = index < 0
    ? related.find(x => x.id === p.lastProject) ?? related.find(x => !p.done[x.id]) ?? related[0]
    : [...COURSE.slice(index + 1), ...COURSE.slice(0, index)].find(x => !p.done[x.id])
  return (
    <Link to={next?.href ?? '/workbench'} className="card next-up">
      <span className="eyebrow">{!next ? 'All projects complete' : index < 0 ? 'Try it in a project' : `Up next · Level ${next.level}`}</span>
      <strong>{next?.title ?? 'Build your own circuit'} →</strong>
      <span className="muted">{next?.blurb ?? 'Open the workbench to design something of your own.'}</span>
    </Link>
  )
}
