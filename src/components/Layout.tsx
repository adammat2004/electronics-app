import { NavLink, Outlet, Link } from 'react-router-dom'
import { BoltIcon } from './Icons'
import Search from './Search'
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
          <NavLink to="/path">Path</NavLink>
          <NavLink to="/theory">Theory</NavLink>
          <NavLink to="/projects">Projects</NavLink>
          <NavLink to="/workbench">Workbench</NavLink>
          <NavLink to="/glossary">Parts</NavLink>
        </nav>
        <div className="header-tools">
          <Search />
          <Link to="/path" className="level-chip" title="Your current level">Lvl {level.n} · {level.name}</Link>
        </div>
      </header>
      <main id="main">
        <Outlet />
      </main>
    </>
  )
}
