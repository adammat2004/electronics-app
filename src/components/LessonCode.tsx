import { THEORY_EXERCISES } from '../content/coding/theory'
import ExerciseCard from './ExerciseCard'

/** The coding exercise that belongs to a theory lesson. It counts as goal `n`. */
export default function LessonCode({ lesson, n, title }: { lesson: string; n: number; title: string }) {
  return <ExerciseCard id={lesson} n={n} title={title} {...THEORY_EXERCISES[lesson]} />
}
