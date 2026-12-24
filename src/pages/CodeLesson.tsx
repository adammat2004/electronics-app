import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Check, Lightbulb } from 'lucide-react'
import { CODE_LESSONS } from '../content/coding'
import type { CodeLessonContent, Exercise } from '../content/coding/types'
import { Lesson, Prose } from '../components/LessonKit'
import RichText, { Inline } from '../components/RichText'
import { Board, Editor, Output, RunButton, VerdictNote } from '../components/CodeRunner'
import { useMarkedRun } from '../sim/useMarkedRun'
import { useProgress } from '../state/progress'
import '../components/coding.css'

export default function CodeLessonRoute() {
  const { id } = useParams()
  const lesson = CODE_LESSONS.find(l => l.id === id)
  if (!lesson) return <div className="page narrow"><h1>Lesson not found</h1><Link to="/theory">See all lessons</Link></div>
  return <CodeLesson key={lesson.id} lesson={lesson} />
}

function CodeLesson({ lesson }: { lesson: CodeLessonContent }) {
  const goals = lesson.parts.filter(p => p.exercise).length
  const numbers = lesson.parts.map((part, i) => part.exercise ? lesson.parts.slice(0, i).filter(p => p.exercise).length : -1)
  return <Lesson id={lesson.id} goals={goals} quiz={lesson.quiz} lead={lesson.lead} work="exercises">
    {lesson.parts.map((part, i) => <div className="code-part" key={part.title}>
      <Prose><h2>{part.title}</h2><RichText blocks={part.text} /></Prose>
      {part.exercise && <ExerciseCard lesson={lesson} exercise={part.exercise} n={numbers[i]} total={goals} />}
    </div>)}
    <Prose><h2>{lesson.lang === 'python' ? 'On your own computer' : 'On a real board'}</h2><RichText blocks={lesson.real} /></Prose>
  </Lesson>
}

function ExerciseCard({ lesson, exercise: x, n, total }: { lesson: CodeLessonContent; exercise: Exercise; n: number; total: number }) {
  const { id, lang } = lesson
  const [p, update] = useProgress()
  const key = `${id}:${n}`
  const code = p.sketches[key] ?? x.starter
  const passed = !!p.passed[id]?.[n]
  const [help, setHelp] = useState<'hint' | 'solution' | null>(null)
  const sim = useMarkedRun(lang, code, x.tests, () => update(s => ({ ...s, passed: { ...s.passed, [id]: { ...s.passed[id], [n]: true } } })))
  const setCode = (v: string) => update(s => ({ ...s, sketches: { ...s.sketches, [key]: v } }))
  return <section className="card try-it code-exercise" aria-label={`Exercise ${n + 1}`}>
    <div className="try-head"><h3>Exercise {n + 1} of {total}</h3><span className={`pill ${passed ? 'done' : 'teal'}`}>{passed ? <><Check size={13} strokeWidth={3} /> Done</> : 'Your turn'}</span></div>
    <ol className="code-task">{x.task.map(t => <li key={t}><Inline text={t} /></li>)}</ol>
    <Editor sim={sim} code={code} starter={x.starter} fileName={lang === 'python' ? 'main.py' : 'sketch.ino'} onChange={setCode} />
    <div className="code-actions">
      <RunButton sim={sim} />
      <button type="button" className="hint-button" aria-expanded={help === 'hint'} onClick={() => setHelp(help === 'hint' ? null : 'hint')}><Lightbulb size={16} />{help === 'hint' ? 'Hide hint' : 'Get a hint'}</button>
      <button type="button" className="hint-button" aria-expanded={help === 'solution'} onClick={() => setHelp(help === 'solution' ? null : 'solution')}>{help === 'solution' ? 'Hide solution' : 'Show solution'}</button>
    </div>
    {help === 'hint' && <p className="tip"><Inline text={x.hint} /></p>}
    {help === 'solution' && <div className="stack">
      <pre className="code-snippet" tabIndex={0}>{x.solution}</pre>
      <button type="button" className="btn btn-ghost use-solution" onClick={() => { sim.reset(); setCode(x.solution); setHelp(null) }}>Replace my code</button>
    </div>}
    {sim.verdict && <VerdictNote verdict={sim.verdict} well={x.well} />}
    {x.led && <Board lit={sim.lit} />}
    <Output lang={lang} sim={sim} />
  </section>
}
