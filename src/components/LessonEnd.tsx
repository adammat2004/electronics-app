import { allCorrect } from '../content/quiz'
import { Link } from 'react-router-dom'
import Quiz, { type Question } from './Quiz'
import { useProgress } from '../state/progress'
import { activeTrack, trackHref } from '../content/tracks'
import NextUp from './NextUp'

/** Quiz plus the "mark complete" footer every lesson ends with. */
export default function LessonEnd({ lessonId, questions, goals = 0, work = 'experiments' }: { lessonId: string; questions: Question[]; goals?: number; work?: string }) {
  const [p, update] = useProgress()
  const done = !!p.done[lessonId]
  const allRight = allCorrect(p.quiz[lessonId], questions)
  const tried = Array.from({ length: goals }, (_, i) => p.passed[lessonId]?.[i]).every(Boolean)
  const track = activeTrack(p)
  return (
    <>
      <Quiz lessonId={lessonId} questions={questions} />
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <Link to={trackHref(track)} className="btn btn-ghost">Back to path</Link>
        {done ? (
          <Link to={trackHref(track)} className="btn btn-primary">{track ? `Back to ${track.title}` : 'Back to all paths'}</Link>
        ) : (
          <button type="button" className="btn btn-primary" disabled={!allRight || !tried} onClick={() => update((s) => ({ ...s, done: { ...s.done, [lessonId]: true } }))}>
            {!tried ? `Finish the ${work} first` : allRight ? 'Mark lesson complete' : 'Answer the quiz to finish'}
          </button>
        )}
      </div>
      {done && <NextUp after={lessonId} />}
    </>
  )
}
