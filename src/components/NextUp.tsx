import { Link } from 'react-router-dom'
import { nextAfter, trackHref } from '../content/tracks'
import { useProgress } from '../state/progress'

/** What to do after a lesson or project. Follows the active path when the item belongs to it. */
export default function NextUp({ after }: { after: string }) {
  const [p] = useProgress()
  const { track, kind, item, level } = nextAfter(p, after)
  if (track) {
    return (
      <Link to={item?.href ?? trackHref()} className="card next-up">
        <span className="eyebrow">{item ? `Up next · ${kind}` : 'Path complete'}</span>
        <strong>{item?.title ?? `You finished ${track.title}`} →</strong>
        <span className="muted">{item?.blurb ?? 'Choose another path. Everything you’ve done already counts towards it.'}</span>
      </Link>
    )
  }
  return (
    <Link to={item?.href ?? '/workbench'} className="card next-up">
      <span className="eyebrow">{!item ? 'All projects complete' : level === undefined ? 'Try it in a project' : `Up next · Level ${level}`}</span>
      <strong>{item?.title ?? 'Build your own circuit'} →</strong>
      <span className="muted">{item?.blurb ?? 'Open the workbench to design something of your own.'}</span>
    </Link>
  )
}
