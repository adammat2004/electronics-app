import { Link } from 'react-router-dom'
import { COURSE, projectsFor } from '../content/path'
import { useProgress } from '../state/progress'

/** After a concept, apply it in a build. After a project, keep following the path. */
export default function NextUp({ after }: { after: string }) {
  const [p] = useProgress()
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
