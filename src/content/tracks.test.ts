import { expect, test } from 'vitest'
import { CONCEPTS, COURSE } from './path'
import { TRACKS, itemsProgress, nextInTrack, trackById, trackItems, unitOf } from './tracks'
import type { Progress } from '../state/progress'

const EMPTY: Progress = { mode: 'sim', done: {}, projectStep: {}, quiz: {}, sketches: {}, passed: {}, saved: {} }

test('every path teaches a lesson before the project that needs it, in units that end in practice', () => {
  for (const track of TRACKS) {
    const ids = trackItems(track).map(x => x.id)
    expect(new Set(ids).size, track.id).toBe(ids.length)
    for (const x of trackItems(track)) {
      if (x.kind !== 'project') continue
      for (const lesson of x.item.concepts) {
        expect(ids.indexOf(lesson), `${track.id}: ${lesson} before ${x.id}`).toBeGreaterThanOrEqual(0)
        expect(ids.indexOf(lesson), `${track.id}: ${lesson} before ${x.id}`).toBeLessThan(ids.indexOf(x.id))
      }
    }
    for (const unit of track.units) expect(unit.items.at(-1)!.kind, `${track.id}: ${unit.title}`).toBe('project')
  }
  expect(trackItems(trackById('full-course')!)).toHaveLength(COURSE.length + CONCEPTS.length)
})

test('progress is shared between paths and the next step follows the path', () => {
  const track = trackById('electrical-engineer')!
  expect(nextInTrack(track, EMPTY)?.id).toBe('ohms-law')
  const p: Progress = { ...EMPTY, done: { 'ohms-law': true }, lastProject: 'flashlight', projectStep: { flashlight: 2 } }
  expect(nextInTrack(track, p)?.id).toBe('flashlight')
  expect(nextInTrack(track, p, 'ohms-law')?.id).toBe('series-parallel')
  for (const t of TRACKS) expect(itemsProgress(trackItems(t), p).done, t.id).toBe(1)
  const all: Progress = { ...EMPTY, done: Object.fromEntries(trackItems(track).map(x => [x.id, true])) }
  expect(itemsProgress(trackItems(track), all)).toMatchObject({ complete: true, pct: 100 })
  expect(nextInTrack(track, all)).toBeUndefined()
  expect(unitOf(track, 'thevenin')?.n).toBe(2)
  expect(unitOf(track, 'weather')).toBeUndefined()
})
