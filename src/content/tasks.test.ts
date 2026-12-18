import { describe, expect, it } from 'vitest'
import { PROJECTS } from './projects'
import { TASKS, failedCheck } from './tasks'
import { parseSketch } from '../sim/sketch'
import { parsePython } from '../sim/python'

describe('project tasks', () => {
  for (const p of PROJECTS) {
    const tasks = TASKS[p.id]
    it(`${p.id} has one task per step`, () => {
      expect(tasks, p.id).toBeDefined()
      expect(tasks.length).toBe(p.steps.length)
    })
    tasks?.forEach((t, i) => {
      if (t.task.kind === 'quiz') {
        it(`${p.id} step ${i + 1} quiz answer is in range`, () => {
          const q = t.task as Extract<typeof t.task, { kind: 'quiz' }>
          expect(q.answer).toBeLessThan(q.options.length)
        })
      }
      if (t.task.kind === 'build') it(`${p.id} step ${i + 1} build has a challenge`, () => expect(p.build).toBeDefined())
      if (t.task.kind === 'code') {
        const task = t.task
        it(`${p.id} step ${i + 1}: the starting code does not already pass`, () => {
          expect(failedCheck(task, p.sketch)).not.toBeNull()
        })
        if (t.solution) {
          it(`${p.id} step ${i + 1}: the solution passes and parses`, () => {
            expect(failedCheck(task, t.solution!)).toBeNull()
            const parsed = p.lang === 'python' ? parsePython(t.solution!) : parseSketch(t.solution!)
            expect(parsed.ok).toBe(true)
          })
        }
      }
    })
  }
})
