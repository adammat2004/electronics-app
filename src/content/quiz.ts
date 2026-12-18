import type { Question } from '../components/Quiz'

export function allCorrect(answers: Record<number, number> | undefined, questions: Question[]) {
  return questions.every((q, i) => answers?.[i] === q.right)
}
