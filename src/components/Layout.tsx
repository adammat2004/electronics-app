import { NavLink, Outlet, Link } from 'react-router-dom'
import { BoltIcon } from './Icons'
import { LEVELS, levelProgress } from '../content/path'
import { useProgress } from '../state/progress'

export function currentLevel(done: Record<string, boolean>) {
  return LEVELS.find((l) => levelProgress(l, done).finished < l.items.length) ?? LEVELS[LEVELS.length - 1]
}

export default function Layout() {
  const [p] = useProgress()
  const level = currentLevel(p.done)
  return (
    <>
      <a href="#main" className="sr-only">Skip to content</a>
      <header className="header">
        <Link to="/" className="brand">
          <BoltIcon />
          Spark Lab
        </Link>
        <nav className="nav" aria-label="Main">
          <NavLink to="/" end>Home</NavLink>
          <NavLink to="/path">Learning path</NavLink>
          <NavLink to="/theory/ohms-law">Theory</NavLink>
          <NavLink to="/projects/blink-led">Projects</NavLink>
          <NavLink to="/workbench">Workbench</NavLink>
          <NavLink to="/glossary">Parts &amp; glossary</NavLink>
        </nav>
        <div className="level-chip">
          <span className="dot" />
          Level {level.n} · {level.name}
        </div>
      </header>
      <main id="main">
        <Outlet />
      </main>
    </>
  )
}
