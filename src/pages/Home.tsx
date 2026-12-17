import { Link } from 'react-router-dom'
import { LEVELS, levelProgress } from '../content/path'
import { PROJECTS } from '../content/projects'
import { useProgress } from '../state/progress'
import ModeToggle from '../components/ModeToggle'
import { BookIcon, ChipIcon } from '../components/Icons'

export default function Home() {
  const [p] = useProgress()
  const started = Object.keys(p.done).length > 0 || Object.keys(p.projectStep).length > 0

  // The next thing to do is the first available item on the path that isn't done.
  const items = LEVELS.flatMap((lv) => lv.items.map((it) => ({ ...it, level: lv })))
  const item = items.find((it) => it.href && !p.done[it.id])
  const project = item?.kind !== 'theory' ? PROJECTS.find((x) => x.id === item?.id) : undefined
  const step = project ? Math.min(p.projectStep[project.id] ?? 0, project.steps.length - 1) : 0
  const inProject = !!project && step > 0
  const next = !item
    ? { eyebrow: 'All caught up', title: 'More lessons are on the way', body: 'You have finished everything available so far. Look ahead at what comes next.', href: '/path', cta: 'See the learning path' }
    : {
        eyebrow: inProject ? 'Continue your project' : started ? `Up next · Level ${item.level.n}` : 'Start here',
        title: item.title,
        body: inProject ? `Step ${step + 1} of ${project!.steps.length}: ${project!.steps[step].title.toLowerCase()}.` : item.blurb ?? '',
        href: item.href!,
        cta: project ? (inProject ? 'Continue project' : 'Start project') : 'Start the lesson',
      }
  const pct = project ? Math.round((step / project.steps.length) * 100) : 0

  return (
    <div className="page">
      <div className="stack" style={{ gap: 8 }}>
        <h1>{started ? 'Welcome back. Let’s make something light up.' : 'Learn electronics by building things.'}</h1>
        <p className="lead">Short theory lessons and step-by-step projects for Arduino and Raspberry Pi. No kit needed: every project runs in the simulator.</p>
      </div>

      <div className="row">
        <section className="card-dark" style={{ flex: '2 1 520px', minWidth: 0, display: 'flex', flexWrap: 'wrap', gap: 28, alignItems: 'center' }}>
          <div className="stack" style={{ flex: '1 1 300px' }}>
            <span style={{ fontSize: 13, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#F5C46A' }}>{next.eyebrow}</span>
            <h2 style={{ fontSize: 30 }}>{next.title}</h2>
            <p style={{ color: '#C9CFD8', lineHeight: 1.5 }}>{next.body}</p>
            {inProject && (
              <div className="bar" style={{ background: '#2B313B' }} aria-label={`${pct}% complete`}>
                <span style={{ width: `${pct}%`, background: 'var(--amber)' }} />
              </div>
            )}
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 4 }}>
              <Link to={next.href} className="btn btn-amber">{next.cta}</Link>
              <Link to="/path" className="btn btn-ghost-dark">See the learning path</Link>
            </div>
          </div>
          <svg width="200" height="170" viewBox="0 0 200 170" aria-hidden="true">
            <circle cx="100" cy="62" r="56" fill="#F5A524" opacity="0.18" />
            <circle cx="100" cy="62" r="36" fill="#F5A524" opacity="0.3" />
            <path d="M78 96 V60 a22 22 0 0 1 44 0 V96 z" fill="#FF5A4E" />
            <rect x="72" y="96" width="56" height="8" rx="2" fill="#E04237" />
            <line x1="88" y1="104" x2="88" y2="160" stroke="#C9CFD8" strokeWidth="4" />
            <line x1="112" y1="104" x2="112" y2="150" stroke="#C9CFD8" strokeWidth="4" />
          </svg>
        </section>

        <section className="card stack" style={{ flex: '1 1 280px', minWidth: 0, gap: 16 }}>
          <h2 style={{ fontSize: 20 }}>How do you want to learn?</h2>
          <p className="muted" style={{ fontSize: 15, lineHeight: 1.5 }}>Every project works in the simulator. Have the parts? Switch to build mode for real wiring steps.</p>
          <ModeToggle />
          <p className="muted" style={{ fontSize: 14 }}>
            {p.mode === 'sim' ? 'Projects open in the in-browser simulator. No parts needed.' : 'Projects show wiring diagrams, parts checklists and upload steps for your board.'}
          </p>
        </section>
      </div>

      <section className="stack" style={{ gap: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 8 }}>
          <h2 style={{ fontSize: 24 }}>Your learning path</h2>
          <Link to="/path" style={{ fontWeight: 600, fontSize: 15 }}>See the full path</Link>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 16 }}>
          {LEVELS.map((lv) => {
            const prog = levelProgress(lv, p.done)
            const available = lv.items.some((i) => i.href)
            return (
              <Link key={lv.n} to="/path" className="card stack" style={{ padding: 18, gap: 10, textDecoration: 'none', color: 'var(--ink)' }}>
                <span className="muted" style={{ fontSize: 13, fontWeight: 600 }}>Level {lv.n}</span>
                <span style={{ fontFamily: 'var(--display)', fontWeight: 700, fontSize: 17 }}>{lv.name}</span>
                <div className="bar" style={{ height: 6 }}><span style={{ width: `${prog.pct}%` }} /></div>
                <span className="muted" style={{ fontSize: 13 }}>{available ? `${prog.finished} of ${prog.total} done` : 'Coming soon'}</span>
              </Link>
            )
          })}
        </div>
      </section>

      <section className="row">
        <Link to="/theory/ohms-law" className="card" style={{ flex: '1 1 320px', textDecoration: 'none', color: 'var(--ink)', display: 'flex', gap: 16 }}>
          <span style={{ flex: '0 0 44px', height: 44, borderRadius: 10, background: 'var(--teal-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><BookIcon /></span>
          <span className="stack" style={{ gap: 6 }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--teal)' }}>Theory · 8 min</span>
            <span style={{ fontFamily: 'var(--display)', fontWeight: 700, fontSize: 19 }}>Ohm's law: why your LED needs a resistor</span>
            <span className="muted" style={{ fontSize: 15 }}>Play with voltage and resistance and watch the current change.</span>
          </span>
        </Link>
        <Link to="/glossary" className="card" style={{ flex: '1 1 320px', textDecoration: 'none', color: 'var(--ink)', display: 'flex', gap: 16 }}>
          <span style={{ flex: '0 0 44px', height: 44, borderRadius: 10, background: 'var(--amber-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ChipIcon /></span>
          <span className="stack" style={{ gap: 6 }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--amber-ink)' }}>Reference</span>
            <span style={{ fontFamily: 'var(--display)', fontWeight: 700, fontSize: 19 }}>Parts and glossary</span>
            <span className="muted" style={{ fontSize: 15 }}>What each component in a starter kit does, in plain words.</span>
          </span>
        </Link>
      </section>
    </div>
  )
}
