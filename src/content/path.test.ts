import { expect, test } from 'vitest'
import { COURSE, CONCEPTS, projectsFor, pathProgress, recommendation, relatedConcepts } from './path'
import { TASKS } from './tasks'
import type { Progress } from '../state/progress'

test('every concept has a practical project and all code steps match the catalogue', () => {
  expect(new Set(COURSE.map(p => p.id)).size).toBe(COURSE.length)
  for (const c of CONCEPTS) expect(projectsFor(c.id).length, c.id).toBeGreaterThan(0)
  for (const p of COURSE) {
    expect(relatedConcepts(p), p.id).not.toContain(undefined)
    if (TASKS[p.id]) expect(TASKS[p.id], p.id).toHaveLength(p.steps)
  }
})

test('resume the last open project and count passed steps independently of navigation', () => {
  const progress: Progress = {mode:'sim', done:{}, quiz:{}, saved:{}, sketches:{}, passed:{fan:{0:true}}, projectStep:{fan:0}, lastProject:'fan'}
  expect(recommendation(progress)?.id).toBe('fan')
  expect(pathProgress(progress).steps).toBe(1)
  progress.done.fan = true
  expect(recommendation(progress)?.id).toBe('blink-led')
  for (const p of COURSE) progress.done[p.id] = true
  expect(recommendation(progress)).toBeUndefined()
  expect(pathProgress(progress)).toMatchObject({complete:true,pct:100,steps:116})
})
