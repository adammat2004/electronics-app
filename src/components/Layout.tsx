import { Suspense, useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, Link, useLocation } from 'react-router-dom'
import { BookOpen, Bookmark, Bot, ChevronDown, CircuitBoard, Menu, X } from 'lucide-react'
import { CONCEPTS } from '../content/path'
import { useProgress } from '../state/progress'
import Search from './Search'
import LessonSpace from './LessonSpace'

function Profile() {
  const [p, update] = useProgress()
  const ref = useRef<HTMLDetailsElement>(null)
  const saved = Object.values(p.saved).filter(Boolean).length
  return (
    <details className="popover profile" ref={ref}>
      <summary aria-label="Learner profile" title="Learner profile">
        <span className="avatar">{p.name?.slice(0, 1).toUpperCase() || <Bot size={23} strokeWidth={2.2} />}</span>
        <ChevronDown size={15} />
      </summary>
      <div className="popover-body">
        <strong>{p.name || 'Your profile'}</strong>
        <p>Progress and saved projects stay in this browser.</p>
        <form onSubmit={event => {
          event.preventDefault()
          const name = new FormData(event.currentTarget).get('name')?.toString().trim()
          update(s => ({ ...s, name }))
          if (ref.current) ref.current.open = false
        }}>
          <label htmlFor="learner-name">Display name</label>
          <div>
            <input id="learner-name" name="name" defaultValue={p.name} placeholder="Your name" maxLength={24} />
            <button type="submit" className="btn btn-primary btn-tiny">Save</button>
          </div>
        </form>
        <Link to="/projects?saved=1"><Bookmark size={17} /> Saved projects ({saved})</Link>
      </div>
    </details>
  )
}

export default function Layout() {
  const { pathname, search } = useLocation()
  const [open, setOpen] = useState(false)
  const header = useRef<HTMLElement>(null)
  const [p] = useProgress()
  const concept = CONCEPTS.find(c => c.href === pathname)
  useEffect(() => {
    const closeMenus = (event?: Event) => {
      const target = event?.target
      header.current?.querySelectorAll('details[open]').forEach(el => {
        if (!(target instanceof Node && el.contains(target))) el.removeAttribute('open')
      })
      if (!(target instanceof Node && header.current?.contains(target))) setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') closeMenus() }
    document.addEventListener('pointerdown', closeMenus)
    document.addEventListener('focusin', closeMenus)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', closeMenus)
      document.removeEventListener('focusin', closeMenus)
      document.removeEventListener('keydown', onKey)
    }
  }, [])

  return (
    <>
      <a href="#main" className="sr-only skip-link" onClick={e => { e.preventDefault(); document.getElementById('main')?.focus() }}>Skip to content</a>
      <header className="header" ref={header} onClick={e => {
        if ((e.target as Element).closest('a')) {
          setOpen(false)
          header.current?.querySelectorAll('details[open]').forEach(el => el.removeAttribute('open'))
        }
      }}>
        <div className="header-inner">
          <Link to="/" className="brand"><img src="/favicon.svg" width="34" height="34" alt="" />Spark Lab</Link>
          <span className="brand-tag">Electronics Learning App</span>
          <nav id="navigation" className={`nav${open ? ' open' : ''}`} aria-label="Main">
            <NavLink to="/" end>Dashboard</NavLink>
            <NavLink to="/paths">Paths</NavLink>
            <NavLink to="/projects">Projects</NavLink>
            <NavLink to="/workbench">Workbench</NavLink>
            <details className={`popover resources${concept || ['/theory', '/glossary'].includes(pathname) ? ' current' : ''}`}>
              <summary>Resources <ChevronDown size={14} /></summary>
              <div className="popover-body">
                <Link to="/theory"><BookOpen size={18} />Lessons</Link>
                <Link to="/glossary"><CircuitBoard size={18} />Parts & glossary</Link>
              </div>
            </details>
          </nav>
          <div className="header-tools">
            <Search key={pathname + search} />
            <Link to="/projects?saved=1" className="icon-link saved-link" aria-label="Saved projects" title="Saved projects">
              <Bookmark size={21} strokeWidth={1.85} />
              {Object.values(p.saved).some(Boolean) && <i />}
            </Link>
            <Profile />
            <button className="icon-link menu" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="navigation" onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
          </div>
        </div>
      </header>
      <main id="main" tabIndex={-1}>
        <Suspense fallback={<div className="page" role="status">Opening your lab…</div>}>
          {concept ? <LessonSpace concept={concept}><Outlet /></LessonSpace> : <Outlet />}
        </Suspense>
      </main>
    </>
  )
}
