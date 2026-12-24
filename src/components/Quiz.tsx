import { useProgress } from '../state/progress'

export interface Question {
  text: string
  opts: string[]
  right: number
  why: string
}

/** Question `at` of a multiple-choice quiz. Answers are saved with the lesson's progress. */
export default function Quiz({ lessonId, questions, at }: { lessonId: string; questions: Question[]; at: number }) {
  const [p, update] = useProgress()
  const picked = p.quiz[lessonId]?.[at]
  const { text, opts, right, why } = questions[at]
  const pick = (option: number) =>
    update(s => ({ ...s, quiz: { ...s.quiz, [lessonId]: { ...s.quiz[lessonId], [at]: option } } }))

  return <section className="lesson-quiz">
    <h2 className="eyebrow">Question {at + 1} of {questions.length}</h2>
    <fieldset key={at}>
      <legend>{text}</legend>
      {opts.map((label, i) => <button key={label} type="button" aria-pressed={picked === i} className={picked !== i ? undefined : i === right ? 'right' : 'wrong'} onClick={() => pick(i)}>
        <span className="radio" />{label}
      </button>)}
    </fieldset>
    <p role="status" className={picked === undefined ? undefined : `verdict ${picked === right ? 'good' : 'bad'}`}>
      {picked === undefined ? '' : picked === right ? `Correct. ${why}` : `Not quite. ${why}`}
    </p>
  </section>
}
