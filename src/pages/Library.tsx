import { useState, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, Bookmark, Check, Clock3, Search } from 'lucide-react'
import { CONCEPTS, COURSE, COURSES, DIFFICULTIES, PLATFORMS, courseOf, projectsFor, relatedConcepts } from '../content/path'
import ProjectCard from '../components/ProjectCard'
import { useProgress } from '../state/progress'

/** The results under the course that teaches them. Courses with none are left out. */
function ByCourse<T extends { id: string }>({ items, grid, children }: { items: T[]; grid: string; children: (item: T) => ReactNode }) {
  return <>{COURSES.map(course => {
    const mine = items.filter(x => courseOf(x.id) === course)
    return mine.length > 0 && <section key={course.id} className="library-course">
      <div className="section-head ruled"><h2>{course.title}</h2><span className="muted">{mine.length}</span></div>
      <div className={grid}>{mine.map(children)}</div>
    </section>
  })}</>
}

export default function Library({ kind }: { kind: 'lessons' | 'projects' }) {
  const [p] = useProgress()
  const [params, setParams] = useSearchParams()
  const [query, setQuery] = useState('')
  const saved = params.has('saved')
  const board = params.get('board')
  const difficulty = params.get('difficulty')
  const setFilter = (key: string, value: string) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }
  const projects = kind === 'projects'
  const words = query.toLowerCase().replace(/[’']/g, '').trim().split(/\s+/)
  const match = (str: string) => words.every(word => str.toLowerCase().replace(/[’']/g, '').includes(word))
  const visible = COURSE.filter(item => (!saved || p.saved[item.id]) && (!board || item.platform === board)
    && (!difficulty || item.difficulty === difficulty)
    && match([item.title, item.platform, item.blurb, item.topics, ...relatedConcepts(item).map(c => c.title)].join(' ')))
  const concepts = CONCEPTS.filter(c => {
    const related = projectsFor(c.id)
    return (!board || related.some(item => item.platform === board)) && match([c.title, c.blurb, ...related.map(item => item.title)].join(' '))
  })
  const total = projects ? visible.length : concepts.length
  return (
    <div className="page catalog">
      <div className="page-heading">
        <div className="stack">
          <h1>{projects ? 'Projects' : 'Lessons'}</h1>
          <p className="lead">{projects ? 'Simulate each build in your browser or follow along with your own parts.' : 'Experiment with a concept or learn to program, then put it to work in a project.'}</p>
        </div>
        {projects && <button className="btn btn-ghost saved-filter" aria-pressed={saved} onClick={() => setFilter('saved', saved ? '' : '1')}>
          <Bookmark size={17} fill={saved ? 'currentColor' : 'none'} />Saved ({COURSE.filter(x => p.saved[x.id]).length})
        </button>}
      </div>
      <div className="filters">
        <div className="filter-field">
          <Search size={18} />
          <input type="search" aria-label="Filter by keyword" placeholder={projects ? 'Search projects or skills' : 'Search lessons'} value={query} onChange={e => setQuery(e.target.value)} />
        </div>
        <select aria-label="Platform" value={board ?? ''} onChange={e => setFilter('board', e.target.value)}>
          <option value="">All platforms</option>
          {PLATFORMS.map(b => <option key={b}>{b}</option>)}
        </select>
        {projects && <select aria-label="Difficulty" value={difficulty ?? ''} onChange={e => setFilter('difficulty', e.target.value)}>
          <option value="">All levels</option>
          {DIFFICULTIES.map(d => <option key={d}>{d}</option>)}
        </select>}
      </div>
      <span className="sr-only" role="status">{total} {projects ? 'projects' : 'lessons'}</span>
      {total === 0 && <div className="card empty-library">
        <h2>{saved && !COURSE.some(item => p.saved[item.id]) ? 'No saved projects yet' : 'No matches'}</h2>
        <p>{saved ? 'Use the bookmark on a project card to keep it here.' : 'Try a different search or clear the filters.'}</p>
        <button className="btn btn-primary" onClick={() => { setParams({}, { replace: true }); setQuery('') }}>Show all {kind}</button>
      </div>}
      {projects ? <ByCourse items={visible} grid="project-grid">{item => <ProjectCard key={item.id} project={item} />}</ByCourse>
        : <ByCourse items={concepts} grid="concept-grid">{c => {
          const examples = projectsFor(c.id)
          const project = examples.find(item => (!board || item.platform === board) && !p.done[item.id]) ?? examples.find(item => !board || item.platform === board)!
          return (
            <article key={c.id} className="concept">
              <Link to={c.href}>
                <span className="concept-meta"><Clock3 size={15} />{c.minutes} min {p.done[c.id] && <span className="finished"><Check size={14} />Complete</span>}</span>
                <h3>{c.title}</h3><p>{c.blurb}</p>
              </Link>
              <Link to={project.href} className="practice-link"><span>Try it in <strong>{project.title}</strong></span> <ArrowRight size={16} /></Link>
            </article>
          )
        }}</ByCourse>}
    </div>
  )
}
