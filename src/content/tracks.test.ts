import { expect, test } from 'vitest'
import { CONCEPTS, COURSE, COURSES } from './path'
import { ALL_COURSES, FULL_COURSE, TRACKS, courseItems, itemsProgress, nextAfter, nextInTrack, placeOf, trackById, trackItems } from './tracks'
import type { Progress } from '../state/progress'

const EMPTY: Progress = { mode: 'sim', done: {}, projectStep: {}, quiz: {}, sketches: {}, passed: {}, saved: {} }

test('every lesson and project is taught exactly once', () => {
  const ids = COURSES.flatMap(c => c.units.flatMap(u => u.ids))
  expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([])
  expect([...ids].sort()).toEqual([...CONCEPTS, ...COURSE].map(x => x.id).sort())
  const titles = [...CONCEPTS, ...COURSE].map(x => x.title)
  expect(new Set(titles).size).toBe(titles.length)
  const units = COURSES.flatMap(c => c.units.map(u => u.title))
  expect(new Set(units).size).toBe(units.length)
})

test('every path teaches a lesson before the project that needs it, in units that end in practice', () => {
  for (const track of [...TRACKS, FULL_COURSE]) {
    const ids = trackItems(track).map(x => x.id)
    for (const x of trackItems(track)) {
      if (x.kind !== 'project') continue
      for (const lesson of x.item.concepts) {
        expect(ids.indexOf(lesson), `${track.id}: ${lesson} before ${x.id}`).toBeGreaterThanOrEqual(0)
        expect(ids.indexOf(lesson), `${track.id}: ${lesson} before ${x.id}`).toBeLessThan(ids.indexOf(x.id))
      }
    }
  }
  for (const unit of ALL_COURSES.flatMap(c => c.units)) expect(unit.items.at(-1)!.kind, unit.title).toBe('project')
})

test('every path starts with Foundations, and every course is on a path', () => {
  for (const track of TRACKS) expect(track.courses[0].id, track.id).toBe('foundations')
  for (const course of ALL_COURSES) expect(TRACKS.some(t => t.courses.includes(course)), course.id).toBe(true)
})

test('progress is shared between paths and the next step follows the path', () => {
  const track = trackById('electrical-engineer')!
  expect(nextInTrack(track, EMPTY)?.id).toBe('ohms-law')
  const p: Progress = { ...EMPTY, track: track.id, done: { 'ohms-law': true }, lastProject: 'flashlight', projectStep: { flashlight: 2 } }
  expect(nextInTrack(track, p)?.id).toBe('flashlight')
  expect(nextInTrack(track, p, 'ohms-law')?.id).toBe('breadboard')
  for (const t of TRACKS) expect(itemsProgress(trackItems(t), p).done, t.id).toBe(1)
  // The last project of one course leads into the next course on the path.
  expect(nextAfter(p, 'parking-sensor').next?.id).toBe('schematics')
  expect(nextAfter({ ...p, track: 'iot-developer' }, 'parking-sensor').next?.id).toBe('binary')
  // Off the path, or with none chosen, the full course decides.
  expect(nextAfter(p, 'gps')).toMatchObject({ track: FULL_COURSE, next: { id: 'delivery-robot' } })
  expect(nextAfter(EMPTY, 'ohms-law').next?.id).toBe('breadboard')
  const all: Progress = { ...EMPTY, done: Object.fromEntries(trackItems(track).map(x => [x.id, true])) }
  expect(itemsProgress(trackItems(track), all)).toMatchObject({ complete: true, pct: 100 })
  expect(nextInTrack(track, all)).toBeUndefined()
  expect(placeOf(track, 'thevenin')?.course.id).toBe('electrical')
  expect(placeOf(track, 'weather')).toBeUndefined()
  const foundations = ALL_COURSES[0]
  const started: Progress = { ...EMPTY, done: Object.fromEntries(courseItems(foundations).map(x => [x.id, true])) }
  for (const t of TRACKS) expect(itemsProgress(courseItems(t.courses[0]), started).complete).toBe(true)
})

test('a path saved under its old name still opens', () => {
  expect(trackById('learn-to-code')?.id).toBe('foundations')
  expect(trackById('full-course')).toBe(FULL_COURSE)
  expect(trackById('nonsense')).toBeUndefined()
})
