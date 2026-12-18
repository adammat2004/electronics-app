import LevelEyebrow from '../components/LevelEyebrow'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import Breadboard, { type HoleId } from '../components/hardware/Breadboard'
import { BB_H, BB_W, connectedTo, type BbRow, type RailId } from '../components/hardware/geometry'
import { useProgress } from '../state/progress'

const LESSON_ID = 'breadboard'

function parseHole(id: HoleId): { row: BbRow | RailId; col: number } {
  const rail = /^(top|bottom)([+-]):(\d+)$/.exec(id)
  if (rail) return { row: `${rail[1]}${rail[2]}` as RailId, col: parseInt(rail[3], 10) }
  return { row: id[0] as BbRow, col: parseInt(id.slice(1), 10) }
}

function key(row: BbRow | RailId, col: number) {
  return row.length === 1 ? `${row}${col}` : `${row}:${col}`
}

function describe(id: HoleId) {
  const { row, col } = parseHole(id)
  if (row.length > 1) return `${row.startsWith('top') ? 'Top' : 'Bottom'} ${row.endsWith('+') ? 'plus' : 'minus'} rail, hole ${col}`
  return `Hole ${row}${col}`
}

type Challenge =
  | { kind: 'click'; prompt: string; check: (id: HoleId) => boolean; hint: string }
  | { kind: 'yesno'; prompt: string; answer: boolean; why: string }

const CHALLENGES: Challenge[] = [
  { kind: 'click', prompt: 'Click a hole that is connected to c12 (but isn’t c12).', check: (id) => /^[abde]12$/.test(id), hint: 'Holes a to e in the same numbered column are joined.' },
  { kind: 'click', prompt: 'Click a hole that is connected to h20.', check: (id) => /^[fgij]20$/.test(id), hint: 'The bottom half works the same way: f to j in one column.' },
  { kind: 'yesno', prompt: 'Is a5 connected to f5?', answer: false, why: 'No. The channel down the middle splits each column in two, so a–e and f–j are separate.' },
  { kind: 'click', prompt: 'Click any hole on a ground (−) rail.', check: (id) => id.includes('-:'), hint: 'The rails along the edges run the whole length. Blue lines mark the − rails.' },
]

export default function BreadboardLesson() {
  const [p, update] = useProgress()
  const [selected, setSelected] = useState<HoleId | null>('c12')
  const [stage, setStage] = useState(0)
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null)
  const done = !!p.done[LESSON_ID]
  const finished = stage >= CHALLENGES.length

  const highlight = new Set<string>()
  if (selected) {
    const { row, col } = parseHole(selected)
    connectedTo(row, col).forEach((h) => highlight.add(key(h.row, h.col)))
  }

  const advance = () => {
    const next = stage + 1
    setStage(next)
    setFeedback(null)
    if (next >= CHALLENGES.length) update((s) => ({ ...s, done: { ...s.done, [LESSON_ID]: true } }))
  }

  const onHole = (id: HoleId) => {
    setSelected(id)
    const ch = CHALLENGES[stage]
    if (!ch || ch.kind !== 'click') return
    if (ch.check(id)) setFeedback({ ok: true, text: `${describe(id)} is a right answer.` })
    else setFeedback({ ok: false, text: `Not that one. ${ch.hint}` })
  }

  const answerYesNo = (yes: boolean) => {
    const ch = CHALLENGES[stage]
    if (ch?.kind !== 'yesno') return
    setFeedback({ ok: yes === ch.answer, text: ch.why })
  }

  const ch = CHALLENGES[stage]

  return (
    <div className="page" style={{ gap: 28 }}>
      <div className="stack" style={{ gap: 10, maxWidth: 820 }}>
        <LevelEyebrow concept={LESSON_ID} />
        <h1>Reading a breadboard</h1>
        <p className="lead">A breadboard lets you build circuits by pushing parts into holes, with no soldering. The trick is knowing which holes are joined underneath.</p>
      </div>

      <div className="row" style={{ gap: 28 }}>
        <section className="stack" style={{ flex: '1 1 320px', fontSize: 16, lineHeight: 1.65, gap: 16 }}>
          <h2 style={{ fontSize: 22 }}>How the holes connect</h2>
          <p><strong>Columns of five.</strong> In each numbered column, holes a to e are joined by a metal strip under the board. So are f to j.</p>
          <p><strong>The channel.</strong> The gap down the middle splits every column. Nothing crosses it, which is why chips sit across it: each pin gets its own column.</p>
          <p><strong>Power rails.</strong> The long rows along the top and bottom edges, marked + and −, run the full length. Connect them to 5 V and GND once, and every part can reach power nearby.</p>
          <div className="tip">Click any hole on the board. Everything connected to it lights up.</div>
        </section>

        <section className="card stack" style={{ flex: '999 1 560px', minWidth: 0, gap: 16, padding: 18 }}>
          <svg viewBox={`-8 -8 ${BB_W + 16} ${BB_H + 16}`} style={{ width: '100%', height: 'auto', display: 'block' }} aria-label="Interactive breadboard">
            <Breadboard x={0} y={0} highlight={highlight} onHole={onHole} holeLabel={describe} />
          </svg>
          <p className="muted" aria-live="polite" style={{ fontSize: 15 }}>
            {selected ? `${describe(selected)} is connected to ${highlight.size - 1} other hole${highlight.size === 2 ? '' : 's'}.` : 'Click a hole.'}
          </p>
        </section>
      </div>

      <section className="card stack" style={{ gap: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 12 }}>
          <h2 style={{ fontSize: 22 }}>Challenge</h2>
          <span className="pill teal">{Math.min(stage + 1, CHALLENGES.length)} of {CHALLENGES.length}</span>
        </div>
        {finished ? (
          <p style={{ color: 'var(--good)', fontWeight: 600, fontSize: 17 }}>All done. You can read a breadboard, and the lesson is marked complete.</p>
        ) : (
          <>
            <p style={{ fontSize: 17, fontWeight: 600 }}>{ch.prompt}</p>
            {ch.kind === 'yesno' && (
              <div style={{ display: 'flex', gap: 10 }}>
                <button type="button" className="btn btn-ghost" onClick={() => answerYesNo(true)}>Yes</button>
                <button type="button" className="btn btn-ghost" onClick={() => answerYesNo(false)}>No</button>
              </div>
            )}
            {ch.kind === 'click' && <p className="muted" style={{ fontSize: 15 }}>Use the breadboard above.</p>}
            {feedback && (
              <p role="status" style={{ fontWeight: 500, color: feedback.ok ? 'var(--good)' : 'var(--bad)' }}>
                {feedback.ok ? 'Correct. ' : ''}{feedback.text}
              </p>
            )}
            {feedback?.ok && (
              <button type="button" className="btn btn-primary" style={{ alignSelf: 'flex-start' }} onClick={advance}>
                {stage === CHALLENGES.length - 1 ? 'Finish' : 'Next challenge'}
              </button>
            )}
          </>
        )}
      </section>

      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <Link to="/path" className="btn btn-ghost">Back to path</Link>
        <Link to="/projects/blink-led" className="btn btn-primary">{done ? 'Use it: Blink an LED' : 'Skip to Blink an LED'}</Link>
      </div>
    </div>
  )
}
