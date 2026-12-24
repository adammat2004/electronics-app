import type { CodeTest, Lang } from '../../sim/coding'
import type { Question } from '../../components/Quiz'

/**
 * Lesson text. In a string, `code` and **bold** are marked up. A line that
 * starts with "- " is a list item.
 */
export type Block = string | { code: string } | { tip: string }

/** fade: LED on pin 9. button: LED on 13, button on 2. dial: knob on A0, LED on 9. pi: LED on GPIO17, button on GPIO2. */
export type Rig = 'fade' | 'button' | 'dial' | 'pi'

export interface Exercise {
  /** What to do, in order. */
  task: string[]
  starter: string
  solution: string
  hint: string
  tests: CodeTest[]
  /** Show an Arduino with an LED on pin 13. */
  led?: boolean
  /** Or a different circuit to go with the code. */
  rig?: Rig
  /** Said when it works. */
  well: string
}

export interface Part {
  title: string
  text: Block[]
  exercise?: Exercise
}

export interface CodeLessonContent {
  id: string
  lang: Lang
  lead: string
  parts: Part[]
  quiz: Question[]
  /** Where this can be read about on a real computer or board. */
  real: Block[]
}

export interface CodeStep extends Omit<Exercise, 'starter' | 'led' | 'rig'> {
  title: string
  text: Block[]
}

export interface CodeProjectContent {
  id: string
  lang: Lang
  fileName: string
  led?: boolean
  starter: string
  steps: CodeStep[]
}
