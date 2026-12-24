import { Bookmark, Check, CircuitBoard, Clock3, CodeXml, Cpu } from 'lucide-react'
import { Link } from 'react-router-dom'
import { projectProgress, type CourseProject, type Difficulty, type Platform } from '../content/path'
import { useProgress } from '../state/progress'

export function DifficultyIcon({ level }: { level: Difficulty }) {
  const count = level === 'Beginner' ? 1 : level === 'Intermediate' ? 2 : 3
  return <svg width="15" height="15" viewBox="0 0 15 15" fill="currentColor" aria-hidden="true">
    {[0, 1, 2].map(n => <rect key={n} x={1 + n * 5} y={9 - n * 3.5} width="3" height={5 + n * 3.5} rx="1" opacity={n < count ? 1 : 0.3} />)}
  </svg>
}

export function PlatformIcon({ platform }: { platform: Platform }) {
  const Icon = platform === 'Circuits' ? CircuitBoard : platform === 'Programming' ? CodeXml : Cpu
  return <Icon />
}

export function SaveProject({ project }: { project: CourseProject }) {
  const [p, update] = useProgress()
  const saved = !!p.saved[project.id]
  const label = saved ? `Remove ${project.title} from saved projects` : `Save ${project.title}`
  return <button type="button" className="save-project" title={label} aria-label={label} aria-pressed={saved}
    onClick={() => update(s => ({ ...s, saved: { ...s.saved, [project.id]: !saved } }))}>
    <Bookmark size={17} fill={saved ? 'currentColor' : 'none'} strokeWidth={2} />
  </button>
}

export default function ProjectCard({ project }: { project: CourseProject }) {
  const [p] = useProgress()
  const { done, started, count } = projectProgress(project, p)
  return (
    <article className="project-card card">
      <Link to={project.href} aria-label={project.title}>
        <div className={`cover ${project.art}`}>
          <img alt="" src={`/art/${project.id}.webp`} loading="lazy" />
        </div>
        <div className="project-copy">
          <div className="card-kicker">
            <span className={`difficulty ${project.difficulty.toLowerCase()}`}><DifficultyIcon level={project.difficulty} />{project.difficulty}</span>
            {done ? <span className="finished"><Check size={14} />Complete</span> : started ? <span className="in-progress">{count} / {project.steps} steps</span> : null}
          </div>
          <h3>{project.title}</h3>
          <p>{project.blurb}</p>
          <div className="card-bottom"><span><PlatformIcon platform={project.platform} />{project.platform}</span><span><Clock3 />{project.minutes} min</span></div>
        </div>
      </Link>
      <SaveProject project={project} />
    </article>
  )
}
