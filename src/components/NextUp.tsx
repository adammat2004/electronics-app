import { Link } from 'react-router-dom'
import { nextAfter, placeOf, trackHref } from '../content/tracks'
import { useProgress } from '../state/progress'

/** What to do after a lesson or project. Says so when the next item starts a new course. */
export default function NextUp({ after }: { after: string }) {
  const [p] = useProgress()
  const { track, next } = nextAfter(p, after)
  const course = next && placeOf(track, next.id)!.course
  const newCourse = course && course !== placeOf(track, after)?.course
  return (
    <Link to={next?.item.href ?? trackHref()} className="card next-up">
      <span className="eyebrow">{!next ? 'Path complete' : newCourse ? `Next course · ${course.title}` : `Up next · ${next.kind}`}</span>
      <strong>{next?.item.title ?? `You finished ${track.title}`} →</strong>
      <span className="muted">{next?.item.blurb ?? 'Choose another path. Everything you’ve done already counts towards it.'}</span>
    </Link>
  )
}
