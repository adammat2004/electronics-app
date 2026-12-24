import { Link, useParams } from 'react-router-dom'
import { CODE_LESSONS } from '../content/coding'
import type { CodeLessonContent } from '../content/coding/types'
import Lesson from '../components/Lesson'
import { Prose } from '../components/LessonKit'
import RichText from '../components/RichText'
import ExerciseCard from '../components/ExerciseCard'

export default function CodeLessonRoute() {
  const { id } = useParams()
  const lesson = CODE_LESSONS.find(l => l.id === id)
  if (!lesson) return <div className="page narrow"><h1>Lesson not found</h1><Link to="/theory">See all lessons</Link></div>
  return <CodeLesson key={lesson.id} lesson={lesson} />
}

function CodeLesson({ lesson }: { lesson: CodeLessonContent }) {
  const goals = lesson.parts.filter(p => p.exercise).length
  const numbers = lesson.parts.map((part, i) => part.exercise ? lesson.parts.slice(0, i).filter(p => p.exercise).length : -1)
  return <Lesson id={lesson.id} goals={goals} quiz={lesson.quiz} lead={lesson.lead}>
    {lesson.parts.map((part, i) => part.exercise
      ? <ExerciseCard key={part.title} id={lesson.id} lang={lesson.lang} exercise={part.exercise} n={numbers[i]} title={part.title}><RichText blocks={part.text} /></ExerciseCard>
      : <Prose key={part.title}><h2>{part.title}</h2><RichText blocks={part.text} /></Prose>)}
    <Prose><h2>{lesson.lang === 'python' ? 'On your own computer' : 'On a real board'}</h2><RichText blocks={lesson.real} /></Prose>
  </Lesson>
}
