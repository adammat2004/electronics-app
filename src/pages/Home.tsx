import { Link } from 'react-router-dom'
import { ALL_ITEMS, LEVELS, isProject, levelProgress } from '../content/path'
import { PROJECTS } from '../content/projects'
import { useProgress } from '../state/progress'
import ModeToggle from '../components/ModeToggle'

const LOOK = { pot: 0.5, light: 0.7, temp: 21, humidity: 48, pressure: 1013 }

export default function Home() {
  const [p] = useProgress()
  const started = Object.keys(p.done).length > 0 || Object.keys(p.projectStep).length > 0

  // The next thing to do is the first available item on the path that isn't done.
  const available = ALL_ITEMS.filter((it) => it.href)
  const idx = available.findIndex((it) => !p.done[it.id])
  const item = idx >= 0 ? available[idx] : undefined
  const project = item && isProject(item) ? PROJECTS.find((x) => x.id === item.id) : undefined
  const step = project ? Math.min(p.projectStep[project.id] ?? 0, project.steps.length - 1) : 0
  const inProject = !!project && step > 0
  const next = !item
    ? { eyebrow: 'All caught up', title: 'You have finished every lesson', body: 'Try remixing a project, or build your own circuit on the workbench.', href: '/workbench', cta: 'Open the workbench' }
    : {
        eyebrow: inProject ? 'Resume · project' : started ? `Up next · level ${item.level.n}` : 'Start here',
        title: item.title,
        body: inProject ? `Step ${step + 1} of ${project!.steps.length} · ${project!.steps[step].title}. Your code is saved exactly as you left it.` : item.blurb ?? item.level.summary,
        href: item.href!,
        cta: project ? (inProject ? 'Resume build' : 'Start project') : 'Start the lesson',
      }
  const pct = project ? Math.round((step / project.steps.length) * 100) : 0
  const preview = project ?? PROJECTS.find((x) => x.lang !== 'python' && x.id === available.find((it) => isProject(it) && !p.done[it.id])?.id) ?? PROJECTS[0]
  const Circuit = preview.Circuit
  // Light the first LED pin the sketch uses so the preview looks alive.
  const lit = Number(/pinMode\(\s*(\d+)/.exec(preview.sketch)?.[1] ?? 13)

  const level = item?.level ?? LEVELS[LEVELS.length - 1]
  const theory = level.items.filter((it) => it.kind === 'theory' && it.href).slice(0, 4)
  const upNext = idx >= 0 ? available.slice(idx + 1, idx + 4) : []

  return (
    <div className="page home">
      <div className="row" style={{ alignItems: 'stretch' }}>
        <section className="card resume">
          <div className="resume-text">
            <span className="eyebrow">// {next.eyebrow}</span>
            <h1>{next.title}</h1>
            <p className="lead" style={{ fontSize: 16 }}>{next.body}</p>
            {inProject && (
              <div className="bar" style={{ height: 6 }} aria-label={`${pct}% complete`}>
                <span style={{ width: `${pct}%` }} />
              </div>
            )}
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 8 }}>
              <Link to={next.href} className="btn btn-primary">{next.cta}</Link>
              <Link to="/workbench" className="btn btn-ghost">Open the workbench</Link>
            </div>
          </div>
          <Link to={project ? next.href : `/projects/${preview.id}`} className="resume-stage" aria-label={`Open ${preview.title}`}>
            <div className="resume-stage-art" aria-hidden="true">
              <Circuit brightness={(pin) => (pin === lit ? 1 : 0)} pressed={false} look={LOOK} />
            </div>
            <span className="stage-chip">● {preview.lang === 'python' ? 'GPIO' : 'PIN'} {lit} HIGH</span>
          </Link>
        </section>

        <aside className="stack" style={{ flex: '1 1 280px', gap: 16 }}>
          <div className="card stack" style={{ padding: 20, gap: 12 }}>
            <span className="label">Mode</span>
            <ModeToggle />
            <p className="muted" style={{ fontSize: 13.5, lineHeight: 1.5 }}>
              {p.mode === 'sim' ? 'Everything runs in your browser. Switch when your kit is on the desk.' : 'Projects show wiring, a parts checklist and upload steps for your board.'}
            </p>
          </div>
          <Link to="/workbench" className="card diy-home">
            <span className="label">Workbench</span>
            <strong>Build circuits with real parts</strong>
            <span className="muted">Pick resistors, LEDs, sensors and wires from the parts tray and plug them into the breadboard. Every project also has a “Build it yourself” switch.</span>
          </Link>
          {theory.length > 0 && (
            <div className="card stack" style={{ padding: 20, gap: 4 }}>
              <span className="label" style={{ marginBottom: 6 }}>Quick theory · level {level.n}</span>
              {theory.map((t) => (
                <Link key={t.id} to={t.href!} className="quick-link">
                  {t.title}
                  <span>{p.done[t.id] ? 'Done' : 'Read'}</span>
                </Link>
              ))}
            </div>
          )}
        </aside>
      </div>

      <section className="stack" style={{ gap: 14 }}>
        <div className="section-head">
          <h2>Learning path</h2>
          <Link to="/path">Full map</Link>
        </div>
        <div className="level-grid">
          {LEVELS.map((lv) => {
            const prog = levelProgress(lv, p.done)
            const current = lv.n === level.n && !!item
            return (
              <Link key={lv.n} to="/path" className={`card level-tile${current ? ' current' : ''}`}>
                <span className="level-n">{prog.finished === prog.total ? `LVL ${lv.n} · DONE` : current ? `LVL ${lv.n} · NOW` : `LVL ${lv.n}`}</span>
                <strong>{lv.name}</strong>
                <div className="bar" style={{ height: 4 }}><span style={{ width: `${prog.pct}%` }} /></div>
                <span className="muted" style={{ fontSize: 12.5 }}>{prog.finished} of {prog.total} done</span>
              </Link>
            )
          })}
        </div>
      </section>

      {upNext.length > 0 && (
        <section className="stack" style={{ gap: 14 }}>
          <div className="section-head">
            <h2>Up next</h2>
            <Link to="/projects">All projects</Link>
          </div>
          <div className="upnext-grid">
            {upNext.map((it) => {
              const proj = isProject(it)
              return (
                <Link key={it.id} to={it.href!} className="card upnext">
                  <span className={`badge${proj ? ' amber' : ''}`}>{it.kind === 'pi' ? 'PI' : proj ? 'PRJ' : 'THY'}</span>
                  <span className="stack" style={{ gap: 6 }}>
                    <strong>{it.title}</strong>
                    <span className="muted" style={{ fontSize: 14, lineHeight: 1.45 }}>{it.blurb ?? `Level ${it.level.n} · ${it.level.name}`}</span>
                  </span>
                </Link>
              )
            })}
          </div>
        </section>
      )}
    </div>
  )
}
