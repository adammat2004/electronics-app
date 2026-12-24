import { expect, test } from 'vitest'
import { blendTilt, distanceTo, drive, hover, MIX, PLACE, SATELLITES } from './motion'

test('a weak motor pulls the robot off course until the ticks are compared', () => {
  const run = (p: number, i = 0, ramp = 0, rug = false) => drive({ p, i, goal: 2, ramp, rug })
  expect(run(0).side).toBeGreaterThan(.5)
  expect(Math.abs(run(1).side)).toBeLessThan(.05)
  expect(run(1).weave).toBeLessThan(5)
  expect(run(6).weave).toBeGreaterThan(12)
  expect(run(1).along).toBeGreaterThan(2.05)
  expect(Math.abs(run(1, 0, .4).along - 2)).toBeLessThan(.025)
  expect(Math.abs(run(1, 0, .4, true).side)).toBeGreaterThan(.05)
  expect(Math.abs(run(1, 1, .4, true).side)).toBeLessThan(.02)
})

test('blending beats either tilt sensor alone', () => {
  const [accel, blend, gyro] = [0, .96, 1].map(t => blendTilt(t))
  expect(blend.off).toBeLessThan(1.5)
  expect(accel.off).toBeGreaterThan(5)
  expect(accel.bias).toBeLessThan(.5)
  expect(gyro.bias).toBeGreaterThan(15)
})

test('a drone needs D, and stiffer gains resist a gust better', () => {
  expect(hover({ p: 4, d: 0, trust: .98, start: 15 }).crashed).toBe(true)
  const calm = hover({ p: 4, d: 2, trust: .98, start: 15 })
  expect(calm.settles).toBeLessThan(1)
  expect(calm.wobble).toBeLessThan(5)
  expect(hover({ p: 4, d: 2, trust: .98, gust: true }).worst).toBeGreaterThan(6.5)
  expect(hover({ p: 8, d: 3, trust: .98, gust: true }).worst).toBeLessThan(6.5)
})

test('each movement leaves the total lift alone, and no two are mixed up', () => {
  const rows = Object.values(MIX), dot = (a: number[], b: number[]) => a.reduce((s, v, i) => s + v * b[i], 0)
  for (const row of rows) expect(row.reduce((a, b) => a + b)).toBe(0)
  expect([dot(rows[0], rows[1]), dot(rows[0], rows[2]), dot(rows[1], rows[2])]).toEqual([0, 0, 0])
})

test('two satellites leave two places, and the third picks one', () => {
  const other: [number, number] = [7, 18.5]
  for (const n of [0, 1]) expect(Math.abs(distanceTo(other, n) - distanceTo(PLACE, n))).toBeLessThan(.25)
  expect(Math.abs(distanceTo(other, 2) - distanceTo(PLACE, 2))).toBeGreaterThan(1)
  expect(SATELLITES).toHaveLength(3)
})
