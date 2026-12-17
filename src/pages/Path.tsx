import { useState } from 'react'
import { Link } from 'react-router-dom'
import { LEVELS, levelProgress, type ItemKind } from '../content/path'
import { useProgress } from '../state/progress'
import { ChevronIcon } from '../components/Icons'
import { currentLevel } from '../components/Layout'

const KIND: Record<ItemKind, { label: string; bg: string; fg: string; name: string }> = {
  theory: { label: 'T', bg: 'var(--teal-soft)', fg: 'var(--teal)', name: 'Theory lesson' },
  project: { label: 'P', bg: 'var(--amber-soft)', fg: 'var(--amber-ink)', name: 'Hands-on project' },
  pi: { label: 'Pi', bg: 'var(--dark)', fg: '#fff', name: 'Raspberry Pi content' },
}

export default function Path() {
  const [p] = useProgress()
  const [open, setOpen] = useState<Record<number, boolean>>(() => ({ [currentLevel(p.done).n]: true }))

  return (
    <div className="page row" style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 32 }}>
      <aside className="stack" style={{ flex: '1 1 260px', gap: 16 }}>
        <h1>Learning path</h1>
        <p className="muted" style={{ fontSize: 16, lineHeight: 1.55 }}>Six levels from first circuit to your own designs. Each level mixes short theory lessons with a project that uses them.</p>
        <div className="card stack" style={{ padding: 18, gap: 12, fontSize: 14 }}>
          <span style={{ fontWeight: 600 }}>Key</span>
          {Object.values(KIND).map((k) => (
            <span key={k.name} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <KindBadge k={k} />{k.name}
            </span>
          ))}
        </div>
      </aside>

      <div className="stack" style={{ flex: '999 1 560px', minWidth: 0, gap: 16 }}>
        {LEVELS.map((lv) => {
          const prog = levelProgress(lv, p.done)
          const available = lv.items.some((i) => i.href)
          const isOpen = !!open[lv.n]
          const status = !available ? 'Coming soon' : prog.finished === prog.total ? 'Complete' : prog.finished > 0 ? 'In progress' : 'Start here'
          const active = available && prog.finished < prog.total
          return (
            <section key={lv.n} className="card" style={{ padding: 0, overflow: 'hidden', borderColor: active ? 'var(--teal)' : undefined }}>
              <button
                type="button"
                onClick={() => setOpen({ ...open, [lv.n]: !isOpen })}
                aria-expanded={isOpen}
                style={{ width: '100%', border: 0, background: 'transparent', padding: '20px 24px', display: 'flex', alignItems: 'center', gap: 16, textAlign: 'left', cursor: 'pointer', color: 'var(--ink)' }}
              >
                <span style={{ flex: '0 0 44px', height: 44, borderRadius: '50%', background: active ? 'var(--teal)' : 'var(--soft)', color: active ? '#fff' : 'var(--muted)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--display)', fontWeight: 700, fontSize: 18 }}>{lv.n}</span>
                <span className="stack" style={{ flex: 1, gap: 4 }}>
                  <span style={{ fontFamily: 'var(--display)', fontWeight: 700, fontSize: 19 }}>{lv.name}</span>
                  <span className="muted" style={{ fontSize: 14 }}>{lv.summary}</span>
                </span>
                <span className={`pill ${active ? 'amber' : 'grey'}`}>{status}</span>
                <ChevronIcon open={isOpen} />
              </button>
              {isOpen && (
                <ul style={{ listStyle: 'none', margin: 0, borderTop: '1px solid var(--line)', padding: '8px 24px 16px 84px' }}>
                  {lv.items.map((it) => {
                    const done = !!p.done[it.id]
                    const inner = (
                      <>
                        <KindBadge k={KIND[it.kind]} />
                        <span style={{ flex: 1 }}>{it.title}</span>
                        <span style={{ fontSize: 13, fontWeight: 600, color: done ? 'var(--good)' : 'var(--muted)' }}>{done ? 'Done' : it.href ? 'Open' : 'Coming soon'}</span>
                      </>
                    )
                    const style = { display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderBottom: '1px solid #F0F2F5', textDecoration: 'none', color: 'var(--ink)', fontSize: 15 } as const
                    return (
                      <li key={it.id}>
                        {it.href ? <Link to={it.href} style={style}>{inner}</Link> : <div style={{ ...style, color: 'var(--muted)' }}>{inner}</div>}
                      </li>
                    )
                  })}
                </ul>
              )}
            </section>
          )
        })}
      </div>
    </div>
  )
}

function KindBadge({ k }: { k: { label: string; bg: string; fg: string } }) {
  return (
    <span aria-hidden="true" style={{ flex: '0 0 26px', width: 26, height: 26, borderRadius: 8, background: k.bg, color: k.fg, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 12 }}>{k.label}</span>
  )
}
