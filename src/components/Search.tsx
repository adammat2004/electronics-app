import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ALL_ITEMS, isProject } from '../content/path'
import { SearchIcon } from './Icons'

const EXTRA = [
  { title: 'Workbench', href: '/workbench', tag: 'tool' },
  { title: 'Parts and glossary', href: '/glossary', tag: 'reference' },
  { title: 'Learning path', href: '/path', tag: 'map' },
]

const ENTRIES = [
  ...ALL_ITEMS.filter((i) => i.href).map((i) => ({ title: i.title, href: i.href!, tag: isProject(i) ? 'project' : 'lesson', words: `${i.title} ${i.blurb ?? ''} ${i.level.name}` })),
  ...EXTRA.map((e) => ({ ...e, words: e.title })),
]

/** Header search over lessons, projects and tools. Ctrl/⌘ K focuses it. */
export default function Search() {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [sel, setSel] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  const listId = useId()
  const navigate = useNavigate()
  const mac = typeof navigator !== 'undefined' && /Mac/.test(navigator.platform)

  const results = useMemo(() => {
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean)
    if (!terms.length) return []
    return ENTRIES.filter((e) => terms.every((t) => e.words.toLowerCase().includes(t))).slice(0, 7)
  }, [q])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        input.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const go = (href: string) => {
    setQ('')
    setOpen(false)
    input.current?.blur()
    navigate(href)
  }
  const show = open && q.trim() !== ''

  return (
    <div className="search" role="search">
      <SearchIcon />
      <input
        ref={input}
        value={q}
        placeholder="Search lessons, parts…"
        aria-label="Search"
        role="combobox"
        aria-expanded={show}
        aria-controls={listId}
        aria-autocomplete="list"
        onChange={(e) => {
          setQ(e.target.value)
          setSel(0)
          setOpen(true)
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') {
            e.preventDefault()
            setSel((s) => Math.min(s + 1, results.length - 1))
          } else if (e.key === 'ArrowUp') {
            e.preventDefault()
            setSel((s) => Math.max(s - 1, 0))
          } else if (e.key === 'Enter' && results[sel]) {
            go(results[sel].href)
          } else if (e.key === 'Escape') {
            setQ('')
            input.current?.blur()
          }
        }}
      />
      <kbd aria-hidden="true">{mac ? '⌘K' : 'Ctrl K'}</kbd>
      {show && (
        <ul className="search-results" id={listId} role="listbox">
          {results.length === 0 && <li style={{ padding: '8px 10px', color: 'var(--muted)' }}>Nothing matches “{q}”</li>}
          {results.map((r, i) => (
            <li key={r.href} role="option" aria-selected={i === sel}>
              <Link to={r.href} className={i === sel ? 'on' : undefined} onClick={(e) => { e.preventDefault(); go(r.href) }}>
                {r.title}
                <span>{r.tag}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
