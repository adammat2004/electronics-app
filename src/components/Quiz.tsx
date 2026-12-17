import { useProgress } from '../state/progress'

export interface Question {
  text: string
  opts: string[]
  right: number
  why: string
}

/** Multiple-choice quiz whose answers are saved with the lesson's progress. */
export default function Quiz({ lessonId, questions }: { lessonId: string; questions: Question[] }) {
  const [p, update] = useProgress()
  const answers = p.quiz[lessonId] ?? {}
  const pick = (qi: number, oi: number) =>
    update((s) => ({ ...s, quiz: { ...s.quiz, [lessonId]: { ...(s.quiz[lessonId] ?? {}), [qi]: oi } } }))

  return (
    <section className="card stack" style={{ gap: 20 }}>
      <h2 style={{ fontSize: 22 }}>Quick check</h2>
      {questions.map((q, qi) => {
        const picked = answers[qi]
        return (
          <fieldset key={qi} style={{ border: 0, margin: 0, padding: 0 }} className="stack">
            <legend style={{ fontWeight: 600, fontSize: 16, marginBottom: 10 }}>{qi + 1}. {q.text}</legend>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              {q.opts.map((label, oi) => {
                const sel = picked === oi
                const good = sel && oi === q.right
                return (
                  <button key={oi} type="button" aria-pressed={sel} onClick={() => pick(qi, oi)}
                    style={{ minHeight: 44, padding: '10px 16px', borderRadius: 10, border: `2px solid ${sel ? (good ? 'var(--good)' : 'var(--bad)') : 'var(--line-strong)'}`, background: sel ? (good ? 'var(--good-soft)' : 'var(--bad-soft)') : '#fff', color: 'var(--ink)', fontWeight: 500, fontSize: 15, cursor: 'pointer' }}>
                    {label}
                  </button>
                )
              })}
            </div>
            <span role="status" style={{ fontSize: 14, fontWeight: 500, minHeight: 20, color: picked === q.right ? 'var(--good)' : 'var(--bad)' }}>
              {picked === undefined ? '' : picked === q.right ? `Correct. ${q.why}` : `Not quite. ${q.why}`}
            </span>
          </fieldset>
        )
      })}
    </section>
  )
}

export function allCorrect(answers: Record<number, number> | undefined, questions: Question[]) {
  return questions.every((q, i) => answers?.[i] === q.right)
}
