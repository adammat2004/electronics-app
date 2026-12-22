import { expect, test } from 'vitest'
import { junction, loaded, near, thevenin } from './analysis'
import { BENCH, benchLight, readMeter, type BenchState } from './bench'
import { portable, usable, batteryById } from './battery'
import { regulate, supply, zenerRegulator } from './supply'

test('Kirchhoff’s laws hold at the junction and around the loop', () => {
  const c = junction(9, 1000, 2000, 2000)
  expect(c.node).toBeCloseTo(4.5)
  expect(c.i1).toBeCloseTo(c.i2 + c.i3)
  expect(c.v1 + c.node).toBeCloseTo(9)
})

test('a Thévenin equivalent behaves like the divider it replaces', () => {
  const eq = thevenin(9, 1000, 2000)
  expect(eq.volts).toBeCloseTo(6)
  expect(eq.ohms).toBeCloseTo(666.67, 1)
  for (const load of [330, 2000, 10000]) expect(loaded(eq, load).volts).toBeCloseTo(junction(9, 1000, 2000, load).node)
  expect(loaded(eq, Infinity)).toEqual({ volts: eq.volts, milliamps: 0 })
  expect(near('667', eq.ohms)).toBe(true)
  expect(near('', 0)).toBe(false)
  expect(near('700', eq.ohms)).toBe(false)
})

const read = (fault: Parameters<typeof readMeter>[0], patch: Partial<BenchState>) => readMeter(fault, { ...BENCH, ...patch })

test('the bench meter reads a healthy circuit', () => {
  expect(read('none', { red: 'A', black: 'E' }).value).toBeCloseTo(8.98, 1)
  expect(read('none', { red: 'D', black: 'E' }).value).toBeCloseTo(2, 1)
  expect(read('none', { red: 'E', black: 'D' }).value).toBeCloseTo(-2, 1)
  expect(read('none', { mode: 'amps', red: 'A', black: 'B', closed: false }).value).toBeCloseTo(14.8, 0)
  expect(read('none', { mode: 'amps', red: 'A', black: 'E' }).text).toBe('FUSE')
  expect(read('none', { mode: 'ohms', red: 'C', black: 'D' }).text).toBe('Err')
  const off = { mode: 'ohms' as const, power: false }
  expect(read('none', { ...off, red: 'C', black: 'D' }).value).toBeCloseTo(470, 0)
  expect(read('none', { ...off, red: 'D', black: 'C' }).value).toBeCloseTo(470, 0)
  expect(read('none', { ...off, red: 'B', black: 'C' }).value).toBeLessThan(1)
  expect(read('none', { ...off, red: 'D', black: 'E' }).text).toBe('OL')
  expect(benchLight('none', BENCH)).toBe(1)
})

test('each fault leaves its own fingerprint', () => {
  expect(read('joint', { red: 'B' }).value).toBeCloseTo(9, 1)
  expect(read('joint', { red: 'C' }).value).toBeCloseTo(0, 1)
  expect(read('joint', { mode: 'ohms', power: false, red: 'B', black: 'C' }).text).toBe('OL')
  expect(read('reversed', { red: 'D' }).value).toBeCloseTo(9, 1)
  expect(read('battery', { red: 'A', closed: false }).value).toBeCloseTo(7.6, 1)
  expect(read('battery', { red: 'A' }).value).toBeLessThan(5)
  expect(read('resistor', { mode: 'ohms', power: false, red: 'C', black: 'D' }).value).toBeCloseTo(47000, -2)
  for (const fault of ['joint', 'reversed', 'battery', 'resistor'] as const) expect(benchLight(fault, BENCH), fault).toBeLessThan(.5)
})

test('rectify, smooth and regulate', () => {
  const base = { rectifier: 'bridge', capacitance: 0, regulator: 'none', load: 100 } as const
  expect(supply({ ...base, rectifier: 'none' }).raw.min).toBeCloseTo(-12.7, 1)
  expect(supply({ ...base, rectifier: 'half' }).raw.min).toBe(0)
  const rough = supply(base)
  expect(rough.raw.max).toBeCloseTo(11.3, 1)
  expect(supply({ ...base, capacitance: 470 }).ripple).toBeGreaterThan(1)
  expect(supply({ ...base, capacitance: 1000 }).ripple).toBeLessThan(1)
  expect(supply({ ...base, rectifier: 'half', capacitance: 1000 }).ripple).toBeGreaterThan(1)
  const linear = supply({ ...base, capacitance: 2200, regulator: 'linear', load: 500 })
  expect(linear.out.min).toBeCloseTo(5)
  expect(linear.chip).toBeGreaterThan(125)
  const buck = supply({ ...base, capacitance: 2200, regulator: 'buck', load: 500 })
  expect(buck.out.min).toBeCloseTo(5)
  expect(buck.heat).toBeLessThan(.5)
  expect(supply({ ...base, capacitance: 470, regulator: 'linear', load: 500 }).outRipple).toBeGreaterThan(.2)
})

test('zener and DC regulators drop out when they run short of voltage', () => {
  const z = { input: 12, zener: 5.1, series: 220, load: 1000 }
  expect(zenerRegulator(z)).toMatchObject({ output: 5.1, holding: true })
  expect(zenerRegulator({ ...z, load: 100 }).output).toBeLessThan(5.1)
  expect(regulate('linear', 6, 100).output).toBeCloseTo(4)
  expect(regulate('linear', 12, 300).heat).toBeCloseTo(2.1)
  expect(regulate('buck', 12, 300).efficiency).toBeCloseTo(.9)
})

test('battery life follows the voltage curve, sleep and regulator', () => {
  expect(usable(batteryById('aa2'), 3.5)).toBe(0)
  expect(usable(batteryById('li'), 3.5)).toBeCloseTo(.85)
  const run = (battery: string, regulator: string, interval: string) => portable({ battery, regulator, interval })
  expect(run('aa2', 'mcp1700', 'always').days).toBe(0)
  expect(run('pp3', 'mcp1700', 'hour').fried).toBe(true)
  expect(run('pp3', 'buck', 'always').efficiency).toBeGreaterThan(.8)
  expect(run('pp3', 'ams1117', 'always').efficiency).toBeLessThan(.4)
  expect(run('li', 'mcp1700', 'hour').days).toBeGreaterThan(300)
  expect(run('li', 'buck', 'hour').days).toBeLessThan(120)
})
