/** The shapes of a step's task, and short ways to write the common ones. */
export interface CodeCheck {
  /** Tested against the code with comments removed. */
  re: RegExp
  /** Pass when the pattern is NOT found. */
  not?: boolean
  /** Shown when this check fails. */
  hint: string
}

export type Task =
  | { kind: 'quiz'; q: string; options: string[]; answer: number; why: string }
  /** Wire the project's circuit from the parts tray. */
  | { kind: 'build' }
  /** Press Run and see it work. press: the button must be pressed while it runs. */
  | { kind: 'run'; press?: boolean }
  /** Change the code so every check passes, then run it. */
  | { kind: 'code'; checks: CodeCheck[] }

export interface StepTask {
  instructions: string[]
  task: Task
  hints?: string[]
  /** Full code that passes a code task. */
  solution?: string
}

export const build = (what: string, hints: string[] = []): StepTask => ({
  instructions: [what, 'Use the placement guide if you need a starting layout, then check your circuit.'],
  task: { kind: 'build' },
  hints: ['Drag a part from the tray onto the breadboard, or click it and then click the holes.', 'Click any hole to light up everything joined to it. Use it to follow each path from a pin to GND.', ...hints],
})

export const run = (what: string, press = false): StepTask => ({
  instructions: ['Press Run to start the program.', what],
  task: { kind: 'run', press },
  hints: press ? ['Hold the button in the picture (or the Hold button under it) while the sketch runs.'] : ['If the program stops, check the message below the code. You can use Reset to restore the starter code.'],
})

export const quiz = (q: string, options: string[], answer: number, why: string): StepTask => ({
  instructions: ['Read the step, then answer the question.'],
  task: { kind: 'quiz', q, options, answer, why },
})
