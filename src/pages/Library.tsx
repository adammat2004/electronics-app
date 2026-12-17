import { useState } from 'react'
import { Link } from 'react-router-dom'
import { LEVELS, isProject } from '../content/path'
import { PROJECTS } from '../content/projects'
import { useProgress } from '../state/progress'

type Board = 'all' | 'arduino' | 'pi'

/** Every lesson (or every project), grouped by level. */
export default function Library({ kind }: { kind: 'lessons' | 'projects' }) {
  const [p] = useProgress()
  const [board, setBoard] = useState<Board>('all')
  const projects = kind === 'projects'
  const isPi = (id: string, itemKind: string) => itemKind === 'pi' || PROJECTS.find((x) => x.id === id)?.lang === 'python'
  const levels = LEVELS.map((lv) => ({
    ...lv,
    items: lv.items.filter((it) => it.href && isProject(it) === projects && (board === 'all' || (board === 'pi') === isPi(it.id, it.kind))),
  })).filter((lv) => lv.items.length)
  const all = LEVELS.flatMap((lv) => lv.items).filter((it) => it.href && isProject(it) === projects)
  const done = all.filter((it) => p.done[it.id]).length

  return (
    <div className="page">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 16, flexWrap: 'wrap' }}>
        <div className="stack" style={{ gap: 8 }}>
          <h1>{projects ? 'Projects' : 'Theory lessons'}</h1>
          <p className="lead">
            {projects
              ? 'Step-by-step builds. Each one runs in the simulator, and you can build it for real with your kit.'
              : 'Short, hands-on explanations. Each one has something to play with and a quick quiz.'}{' '}
            {done} of {all.length} done.
          </p>
        </div>
        <div role="group" aria-label="Board" className="segmented small">
          <button type="button" aria-pressed={board === 'all'} onClick={() => setBoard('all')}>All</button>
          <button type="button" aria-pressed={board === 'arduino'} onClick={() => setBoard('arduino')}>Arduino</button>
          <button type="button" aria-pressed={board === 'pi'} onClick={() => setBoard('pi')}>Raspberry Pi</button>
        </div>
      </div>
      {levels.map((lv) => (
        <section key={lv.n} className="stack" style={{ gap: 12 }}>
          <h2 style={{ fontSize: 20 }}>
            <span className="muted" style={{ fontWeight: 600, fontSize: 15, marginRight: 8 }}>Level {lv.n}</span>
            {lv.name}
          </h2>
          <div className="library-grid">
            {lv.items.map((it) => {
              const isDone = !!p.done[it.id]
              const pi = isPi(it.id, it.kind)
              return (
                <Link key={it.id} to={it.href!} className="card lib-card">
                  <span className="lib-meta">
                    <span className={`pill ${pi ? 'dark' : projects ? 'amber' : 'teal'}`}>{pi ? 'Raspberry Pi' : projects ? 'Arduino' : 'Theory'}</span>
                    {isDone && <span style={{ color: 'var(--good)' }}>✓ Done</span>}
                  </span>
                  <strong>{it.title}</strong>
                  {it.blurb && <span className="muted">{it.blurb}</span>}
                </Link>
              )
            })}
          </div>
        </section>
      ))}
    </div>
  )
}
