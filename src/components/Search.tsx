import { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Search as SearchIcon, X } from 'lucide-react'
import { CONCEPTS, COURSE } from '../content/path'
import { FULL_COURSE, TRACKS, trackHref } from '../content/tracks'
import { GLOSSARY } from '../content/glossary'

const ENTRIES = [
  ...[...TRACKS, FULL_COURSE].map(t => ({ title: t.title, href: trackHref(t), tag: 'Path', words: `career path ${t.tagline} ${t.outcomes.join(' ')}` })),
  ...COURSE.map(p => ({ ...p, tag: 'Project', words: [p.platform, p.difficulty, p.blurb, p.topics].join(' ') })),
  ...CONCEPTS.map(c => ({ ...c, tag: 'Lesson', words: c.blurb })),
  ...GLOSSARY.map(g => ({ title: g.name, href: '/glossary?part=' + encodeURIComponent(g.name), tag: g.category, words: g.short })),
  { title: 'Workbench', href: '/workbench', tag: 'Tool', words: 'breadboard circuits' },
  { title: 'Learning paths', href: '/paths', tag: 'Guide', words: 'career progress' },
  { title: 'Saved projects', href: '/projects?saved=1', tag: 'Library', words: 'bookmarks' },
]

const normalise = (s: string) => s.toLowerCase().replace(/[’']/g, '')

export default function Search() {
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const listId = useId()
  const mac = /Mac/.test(navigator.platform)
  const terms = normalise(q).split(/\s+/).filter(Boolean)
  const matches = ENTRIES.filter(e => terms.every(t => normalise(e.title + ' ' + e.words).includes(t)))
  if (terms.length) matches.sort((a,b) => Number(normalise(b.title).startsWith(terms[0])) - Number(normalise(a.title).startsWith(terms[0])))
  const results = matches.slice(0, 8)
  const show = () => {
    dialog.current?.showModal()
    input.current?.focus()
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        show()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <>
      <button className="search-trigger" type="button" onClick={show} aria-label="Search projects, lessons and parts">
        <SearchIcon size={18} /><span>Search lessons, projects, parts…</span><kbd>{mac ? '⌘ K' : 'Ctrl K'}</kbd>
      </button>
      <dialog className="search-dialog" aria-label="Search Spark Lab" ref={dialog} onClick={e => { if (e.target === e.currentTarget) dialog.current?.close() }}>
        <div role="search">
          <div className="search-field">
            <SearchIcon size={21} />
            <input ref={input} value={q} placeholder="Search projects, lessons and parts"
              aria-label="Search" role="combobox" aria-expanded="true" aria-controls={listId}
              aria-activedescendant={results[sel] ? listId + sel : undefined} aria-autocomplete="list"
              onChange={e => { setQ(e.target.value); setSel(0) }}
              onKeyDown={e => {
                if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                  e.preventDefault()
                  const i = Math.max(0, Math.min(results.length - 1, sel + (e.key === 'ArrowDown' ? 1 : -1)))
                  setSel(i)
                  document.getElementById(listId + i)?.scrollIntoView({ block: 'nearest' })
                } else if (e.key === 'Enter' && results[sel]) {
                  document.getElementById(listId + sel)?.querySelector('a')?.click()
                }
              }} />
            <button className="icon-link" aria-label="Close search" onClick={() => dialog.current?.close()}><X size={20} /></button>
          </div>
          <div className="search-content">
            <p className="label">{!q.trim() ? 'Explore projects' : results.length ? 'Results' : 'No matches. Try a different term.'}</p>
            <ul id={listId} role="listbox" aria-label="Results">
              {results.map((r,i) => <li id={listId + i} key={r.href} role="option" aria-selected={i === sel}>
                <Link to={r.href} onClick={() => dialog.current?.close()} onMouseMove={() => setSel(i)}>
                  {r.title}<span>{r.tag}</span><ArrowUpRight size={16} />
                </Link>
              </li>)}
            </ul>
          </div>
        </div>
      </dialog>
    </>
  )
}
