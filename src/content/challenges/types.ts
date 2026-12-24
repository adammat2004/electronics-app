import type { HardwareTest } from '../../sim/marker'

/** A coding step added to a project. Any code that passes the tests is accepted. */
export interface Challenge {
  title: string
  body: string
  instructions: string[]
  hints: string[]
  /** The code it opens with. Left out, it's the project's own program. */
  starter?: string
  solution: string
  tests: HardwareTest[]
}

export interface ProjectChallenges {
  /** Checks for the small change that ends the original project. */
  first?: HardwareTest[]
  more: Challenge[]
}

export const BLANK_SKETCH = `// Write the whole program yourself

void setup() {

}

void loop() {

}
`

export const BLANK_SCRIPT = `# Write the whole program yourself

`

/** Swap parts of a program, failing loudly if one isn't there. */
export function edit(code: string, ...swaps: [from: string, to: string][]) {
  for (const [from, to] of swaps) {
    if (!code.includes(from)) throw new Error(`Nothing to replace: ${from}`)
    code = code.replaceAll(from, to)
  }
  return code
}
