import { describe, expect, it } from 'vitest'
import { judge } from '../../sim/coding'
import { conceptById, projectById } from '../path'
import { CODE_LESSONS, CODE_PROJECTS, THEORY_EXERCISES } from '.'

describe('coding lessons', () => {
  for (const lesson of CODE_LESSONS) {
    it(`${lesson.id} is in the catalogue and its quiz has answers`, () => {
      expect(conceptById(lesson.id)?.href).toBe('/theory/' + lesson.id)
      for (const q of lesson.quiz) expect(q.opts[q.right], q.text).toBeDefined()
    })
    lesson.parts.flatMap(p => p.exercise ?? []).forEach((x, i) => {
      it(`${lesson.id} exercise ${i + 1}: the starting code fails and the solution passes`, () => {
        expect(judge(lesson.lang, x.starter, x.tests).ok).toBe(false)
        expect(judge(lesson.lang, x.solution, x.tests)).toEqual({ ok: true, message: '' })
      })
    })
  }
})

describe('exercises in theory lessons', () => {
  for (const [id, { lang, exercise: x }] of Object.entries(THEORY_EXERCISES)) {
    it(`${id}: the starting code fails and the solution passes`, () => {
      expect(conceptById(id)).toBeDefined()
      expect(judge(lang, x.starter, x.tests).ok).toBe(false)
      expect(judge(lang, x.solution, x.tests)).toEqual({ ok: true, message: '' })
    })
  }
})

describe('coding projects', () => {
  for (const p of CODE_PROJECTS) {
    it(`${p.id} matches the catalogue`, () => expect(projectById(p.id)?.steps).toBe(p.steps.length))
    p.steps.forEach((s, i) => {
      it(`${p.id} step ${i + 1}: needs new work, and its solution passes`, () => {
        const before = i ? p.steps[i - 1].solution : p.starter
        expect(judge(p.lang, before, s.tests).ok).toBe(false)
        expect(judge(p.lang, s.solution, s.tests)).toEqual({ ok: true, message: '' })
      })
    })
  }
})
