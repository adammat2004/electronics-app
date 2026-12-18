import { useRef } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, Search } from 'lucide-react'
import { GLOSSARY, type Category } from '../content/glossary'

const FILTERS: { label: string; cat: Category | '' }[] = [
  { label: 'All', cat: '' },
  { label: 'Components', cat: 'Component' },
  { label: 'Boards', cat: 'Board' },
  { label: 'Concepts', cat: 'Concept' },
]

export default function Glossary() {
  const [params, setParams] = useSearchParams()
  const details = useRef<HTMLElement>(null)
  const filter = params.get('category') ?? ''
  const query = params.get('q') ?? ''
  const selected = params.get('part')
  const q = query.trim().toLowerCase()
  const shown = GLOSSARY.filter(g => (!filter || g.category === filter) && (!q ||
    `${g.name} ${g.symbol} ${g.short} ${g.long}`.toLowerCase().includes(q)))
  const startsWith = (name: string) => Number(name.toLowerCase().startsWith(q))
  if (q) shown.sort((a, b) => startsWith(b.name) - startsWith(a.name))
  const sel = shown.find(g => g.name === selected) ?? shown[0]
  const set = (key: string, value: string) => {
    const next = new URLSearchParams(params)
    if (key !== 'part') next.delete('part')
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
    if (key === 'part' && window.matchMedia('(max-width: 860px)').matches) {
      details.current?.scrollIntoView({ block: 'start' })
      details.current?.focus({ preventScroll: true })
    }
  }

  return <div className="page glossary">
    <div className="stack">
      <h1>Parts and glossary</h1>
      <p className="lead">Look up a part or concept and try it in a circuit.</p>
    </div>
    <div className="filters">
      <div className="filter-field">
        <Search size={18} />
        <input aria-label="Search parts and terms" type="search" placeholder="Search parts and terms" value={query} onChange={e => set('q', e.target.value)} />
      </div>
      <div className="segmented" role="group" aria-label="Filter by category">
        {FILTERS.map(f => <button key={f.label} aria-pressed={f.cat === filter} onClick={() => set('category', f.cat)}>{f.label}</button>)}
      </div>
    </div>
    {!sel ? <div className="card empty-library">
      <h2>No matches</h2>
      <p>Try the name of a part, a symbol or a different category.</p>
      <button className="btn btn-primary" onClick={() => setParams({}, { replace: true })}>Show all parts and terms</button>
    </div> : <div className="glossary-body">
      <div className="glossary-list">
        {shown.map(g => <button key={g.name} aria-pressed={g === sel} onClick={() => set('part', g.name)}>
          <span className={g.category.toLowerCase()} aria-hidden="true">{g.symbol}</span>
          <strong>{g.name}</strong>
          <small>{g.short}</small>
        </button>)}
      </div>
      <aside className="card-dark stack" ref={details} tabIndex={-1} aria-live="polite">
        <span className="eyebrow">{sel.category}</span>
        <h2>{sel.name}</h2>
        <p>{sel.long}</p>
        <p className="glossary-tip">{sel.tip}</p>
        <Link to={sel.link.href} className="btn btn-primary">{sel.link.label} <ArrowRight size={17} /></Link>
      </aside>
    </div>}
  </div>
}
