import { describe, expect, it } from 'vitest'
import { PROJECTS } from './projects'
import { TASKS } from './tasks'
import { mark } from '../sim/marker'

describe('project tasks', () => {
  for (const p of PROJECTS) {
    const tasks = TASKS[p.id]
    it(`${p.id} has one task per step, with a title of its own`, () => {
      expect(tasks, p.id).toBeDefined()
      expect(tasks.length).toBe(p.steps.length)
      expect(new Set(p.steps.map(s => s.title)).size).toBe(p.steps.length)
    })
    it(`${p.id} has at least four coding challenges and ends with a program from scratch`, () => {
      expect(tasks.filter(t => t.task.kind === 'code').length).toBeGreaterThanOrEqual(4)
      expect(p.steps.at(-1)!.title).toMatch(/^Write it yourself/)
      const last = tasks.at(-1)!.task
      expect(last.kind === 'code' && last.starter).toBeTruthy()
    })
    tasks?.forEach((t, i) => {
      const { task } = t
      if (task.kind === 'quiz') it(`${p.id} step ${i + 1} quiz answer is in range`, () => expect(task.answer).toBeLessThan(task.options.length))
      if (task.kind === 'build') it(`${p.id} step ${i + 1} build has a challenge`, () => expect(p.build).toBeDefined())
      if (task.kind === 'code') {
        it(`${p.id} step ${i + 1}: the starting code runs but does not pass`, async () => {
          const result = await mark(p, task.starter ?? p.sketch, task.tests)
          expect(result.ok).toBe(false)
          expect(result.message).not.toMatch(/^Fix line|stopped the program/)
        })
        it(`${p.id} step ${i + 1}: the solution passes`, async () => {
          expect(await mark(p, t.solution!, task.tests)).toMatchObject({ ok: true, message: '' })
        })
      }
    })
  }
})
