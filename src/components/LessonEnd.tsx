import { allCorrect } from '../content/quiz'
import { Link } from 'react-router-dom'
import Quiz, { type Question } from './Quiz'
import { useProgress } from '../state/progress'
import NextUp from './NextUp'

/** Quiz plus the "mark complete" footer every lesson ends with. */
export default function LessonEnd({ lessonId, questions }: { lessonId: string; questions: Question[] }) {
  const [p, update] = useProgress()
  const done = !!p.done[lessonId]
  const allRight = allCorrect(p.quiz[lessonId], questions)
  return (
    <>
      <Quiz lessonId={lessonId} questions={questions} />
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <Link to="/path" className="btn btn-ghost">Back to path</Link>
        {done ? (
          <Link to="/path" className="btn btn-primary">Back to the learning path</Link>
        ) : (
          <button type="button" className="btn btn-primary" disabled={!allRight} onClick={() => update((s) => ({ ...s, done: { ...s.done, [lessonId]: true } }))}>
            {allRight ? 'Mark lesson complete' : 'Answer the quiz to finish'}
          </button>
        )}
      </div>
      {done && <NextUp after={lessonId} />}
    </>
  )
}
