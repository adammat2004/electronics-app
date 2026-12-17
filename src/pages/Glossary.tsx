import { useState } from 'react'
import { Link } from 'react-router-dom'
import { GLOSSARY, type Category } from '../content/glossary'

const FILTERS: { label: string; cat: Category | null }[] = [
  { label: 'All', cat: null },
  { label: 'Components', cat: 'Component' },
  { label: 'Boards', cat: 'Board' },
  { label: 'Concepts', cat: 'Concept' },
]

const TINT: Record<Category, [string, string]> = {
  Component: ['var(--amber-soft)', 'var(--amber-ink)'],
  Board: ['var(--dark)', '#fff'],
  Concept: ['var(--teal-soft)', 'var(--teal)'],
}

export default function Glossary() {
  const [filter, setFilter] = useState<Category | null>(null)
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState('LED')

  const q = query.trim().toLowerCase()
  const shown = GLOSSARY.filter((g) => (!filter || g.category === filter) && (!q || `${g.name} ${g.short} ${g.long}`.toLowerCase().includes(q)))
  const sel = GLOSSARY.find((g) => g.name === selected) ?? GLOSSARY[0]

  return (
    <div className="page" style={{ gap: 24 }}>
      <div className="stack" style={{ gap: 8 }}>
        <h1>Parts and glossary</h1>
        <p className="lead">Every component and term used in the lessons, in plain words.</p>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
        <label htmlFor="q" className="sr-only">Search parts and terms</label>
        <input id="q" type="search" placeholder="Search parts and terms" value={query} onChange={(e) => setQuery(e.target.value)}
          style={{ flex: '1 1 280px', minHeight: 46, padding: '0 16px', borderRadius: 10, border: '1px solid var(--line-strong)', fontSize: 16, background: '#fff' }} />
        <div role="group" aria-label="Filter" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {FILTERS.map((f) => {
            const on = f.cat === filter
            return (
              <button key={f.label} type="button" aria-pressed={on} onClick={() => setFilter(f.cat)}
                style={{ minHeight: 44, padding: '0 16px', borderRadius: 99, border: `1px solid ${on ? 'var(--dark)' : 'var(--line-strong)'}`, background: on ? 'var(--dark)' : '#fff', color: on ? '#fff' : 'var(--ink)', fontWeight: 600, fontSize: 14, cursor: 'pointer' }}>
                {f.label}
              </button>
            )
          })}
        </div>
      </div>

      <div className="row">
        <div style={{ flex: '999 1 520px', minWidth: 0, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 14 }}>
          {shown.map((g) => {
            const on = g.name === sel.name
            const [bg, fg] = TINT[g.category]
            return (
              <button key={g.name} type="button" aria-pressed={on} onClick={() => setSelected(g.name)}
                style={{ textAlign: 'left', background: '#fff', border: `2px solid ${on ? 'var(--teal)' : 'var(--line)'}`, borderRadius: 14, padding: 16, display: 'flex', flexDirection: 'column', gap: 10, cursor: 'pointer', color: 'var(--ink)' }}>
                <span aria-hidden="true" style={{ width: 48, height: 48, borderRadius: 12, background: bg, color: fg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--display)', fontWeight: 700, fontSize: 16 }}>{g.symbol}</span>
                <span style={{ fontFamily: 'var(--display)', fontWeight: 700, fontSize: 17 }}>{g.name}</span>
                <span className="muted" style={{ fontSize: 14, lineHeight: 1.45 }}>{g.short}</span>
              </button>
            )
          })}
          {shown.length === 0 && <p className="muted">Nothing matches that search yet.</p>}
        </div>

        <aside className="card-dark stack" style={{ flex: '1 1 300px', padding: 24, position: 'sticky', top: 90 }} aria-live="polite">
          <span style={{ fontSize: 13, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#F5C46A' }}>{sel.category}</span>
          <h2 style={{ fontSize: 26 }}>{sel.name}</h2>
          <p style={{ fontSize: 16, lineHeight: 1.6, color: '#E1E5EA' }}>{sel.long}</p>
          <div className="stack" style={{ borderTop: '1px solid #2B313B', paddingTop: 14, gap: 6, fontSize: 14 }}>
            <span style={{ fontWeight: 600 }}>Good to know</span>
            <span style={{ color: '#C9CFD8', lineHeight: 1.5 }}>{sel.tip}</span>
          </div>
          <Link to={sel.link.href} className="btn btn-amber" style={{ alignSelf: 'flex-start' }}>{sel.link.label}</Link>
        </aside>
      </div>
    </div>
  )
}
