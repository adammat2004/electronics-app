import { Children, Fragment, isValidElement, type ReactElement, type ReactNode } from 'react'
import type { Question } from './Quiz'
import type { Progress } from '../state/progress'
import { allCorrect } from '../content/quiz'
import { Activity, Prose, TryIt } from './LessonKit'
import ExerciseCard from './ExerciseCard'
import LessonCode from './LessonCode'

/** One screen of a lesson. `goals` are the numbered tasks that finish a "do" step. */
export interface Step {
  kind: 'intro' | 'read' | 'do' | 'quiz' | 'end'
  title: ReactNode
  body?: ReactNode
  goals: number[]
}

const flatten = (nodes: ReactNode): ReactNode[] => Children.toArray(nodes)
  .flatMap(n => isValidElement<{ children?: ReactNode }>(n) && n.type === Fragment ? flatten(n.props.children) : [n])

const range = (first: number, count: number) => Array.from({ length: count }, (_, i) => first + i)

/** The title and tasks of an element that is something to do, or null for anything else. */
function activity(el: ReactElement): Pick<Step, 'title' | 'goals'> | null {
  if (el.type === TryIt) {
    const { title, first = 0, goals } = el.props as Parameters<typeof TryIt>[0]
    return { title, goals: range(first, goals.length) }
  }
  if (el.type === Activity) {
    const { title, first = 0, goals } = el.props as Parameters<typeof Activity>[0]
    return { title, goals: range(first, goals) }
  }
  if (el.type === ExerciseCard || el.type === LessonCode) {
    const { title, n } = el.props as Parameters<typeof LessonCode>[0]
    return { title, goals: [n] }
  }
  return null
}

/**
 * Cuts a lesson's content into steps. Each h2 inside a Prose starts a reading
 * step, and each experiment or exercise is a step of its own. Prose without a
 * heading at the very end is a closing note, shown once the lesson is done.
 * Anything else, such as a table, joins the reading step before it.
 */
export function lessonSteps(children: ReactNode, title: ReactNode): { steps: Step[]; note: ReactNode[] } {
  const steps: Step[] = [{ kind: 'intro', title, goals: [] }]
  let note: ReactNode[] = []
  for (const node of flatten(children)) {
    if (!isValidElement<{ children?: ReactNode }>(node)) continue
    const todo = activity(node)
    if (todo) {
      steps.push({ kind: 'do', body: node, ...todo })
    } else if (node.type === Prose) {
      let loose: ReactNode[] = []
      for (const part of flatten(node.props.children)) {
        if (isValidElement<{ children?: ReactNode }>(part) && part.type === 'h2') {
          loose = []
          steps.push({ kind: 'read', title: part.props.children, body: loose, goals: [] })
        } else {
          loose.push(part)
          if (!steps.some(s => s.body === loose)) note = loose
        }
      }
    } else {
      const last = steps[steps.length - 1]
      if (last.kind !== 'read') throw new Error('A lesson figure needs a Prose with a heading before it')
      last.body = [last.body, node]
    }
  }
  steps.push({ kind: 'quiz', title: 'Quick check', goals: [] }, { kind: 'end', title: 'Finish', goals: [] })
  return { steps, note }
}

/** Whether a step needs nothing more from the learner. */
export function stepDone(step: Step, i: number, id: string, questions: Question[], p: Progress) {
  if (step.kind === 'do') return step.goals.every(g => p.passed[id]?.[g])
  if (step.kind === 'quiz') return allCorrect(p.quiz[id], questions)
  if (step.kind === 'end') return !!p.done[id]
  return !!p.done[id] || !!p.read?.[id]?.[i]
}
