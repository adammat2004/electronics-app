import { describe, expect, it } from 'vitest'
import { capacitive, coilCurrent, detect, grid, inductive, resonant, rms, seriesZ, tuner } from './ac'
import { clapSwitch, compare, gainOf } from './opamp'
import { PADS, bend, clashes, connected, trackRise, trackWidth, vias, type Track } from './pcb'
import { simulateArm, simulateHeater } from './pid'
import { timer555, trace555 } from './timer555'

describe('alternating current', () => {
  it('matches textbook values', () => {
    expect(rms(325.27)).toBeCloseTo(230, 1)
    expect(inductive(10_000, .01)).toBeCloseTo(628.3, 1)
    expect(capacitive(50, 1e-6)).toBeCloseTo(3183, 0)
    expect(resonant(.01, 1e-6)).toBeCloseTo(1591.5, 1)
    expect(seriesZ(resonant(.01, 1e-6), 10, .01, 1e-6)).toBeCloseTo(10, 5)
    expect(coilCurrent(5, 50, .1, .002)).toBeCloseTo(.1 * (1 - Math.exp(-1)), 6)
  })
  it('wastes 1/100 of the power at 10 times the voltage', () => {
    const base = { supply: 'ac', down: 1, kW: 100, ohms: 4 } as const
    expect(grid({ ...base, up: 1 }).lossKW).toBeCloseTo(40)
    expect(grid({ ...base, up: 10 }).lossKW).toBeCloseTo(.4)
    expect(grid({ ...base, up: 10, down: 43 }).houseV).toBeCloseTo(231.6, 1)
    expect(grid({ ...base, supply: 'dc', up: 10, down: 43 })).toMatchObject({ houseV: 0, blocked: true })
  })
  it('tunes and separates stations', () => {
    const t = tuner({ uH: 250, pF: 125, ohms: 15 })
    expect(t.f0 / 1000).toBeCloseTo(900, 0)
    expect(t.response(t.f0)).toBeCloseTo(1)
    expect(t.response(936e3)).toBeLessThan(.2)
    expect(tuner({ uH: 250, pF: 125, ohms: 150 }).response(936e3)).toBeGreaterThan(.7)
  })
  it('recovers the sound best with a middle-sized capacitor', () => {
    const e = [1, 10, 1000].map(nF => detect(true, nF).error)
    expect(e[1]).toBeLessThan(.15)
    expect(e[0]).toBeGreaterThan(.3)
    expect(e[2]).toBeGreaterThan(.3)
  })
})

describe('555 timer', () => {
  it('agrees with the datasheet formula', () => {
    const t = timer555({ ra: 4700, rb: 68_000, c: 10e-6 })
    expect(t.hz).toBeCloseTo(1.44 / ((4700 + 136_000) * 10e-6), 1)
    expect(t.duty).toBeGreaterThan(.5)
    expect(timer555({ ra: 4700, rb: 68_000, c: 10e-6, diode: true }).duty).toBeLessThan(.1)
  })
  it('keeps the capacitor between a third and two thirds of the supply', () => {
    const v = trace555({ ra: 4700, rb: 68_000, c: 10e-6 }, 3).map(p => p.cap)
    expect(Math.min(...v)).toBeGreaterThanOrEqual(3 - 1e-6)
    expect(Math.max(...v)).toBeLessThanOrEqual(6 + 1e-6)
  })
})

describe('op-amps and comparators', () => {
  it('needs a gap to stop chatter', () => {
    const wobble = Array.from({ length: 200 }, (_, i) => 2 + i / 200 + .1 * Math.sin(i))
    expect(gainOf(100, 1)).toBe(101)
    expect(compare(wobble, 2.5, 0).switches).toBeGreaterThan(1)
    expect(compare(wobble, 2.5, .4).switches).toBe(1)
  })
  it('clap switch gives one pulse per clap only when it is finished', () => {
    const good = { bias: 2.5, rf: 100, threshold: 3.5, envelope: true, gap: .3 }
    expect(clapSwitch(good)).toMatchObject({ clapPulses: 1, speechPulses: 0, clipped: false })
    expect(clapSwitch({ ...good, gap: 0 }).clapPulses).toBeGreaterThan(1)
    expect(clapSwitch({ ...good, envelope: false }).clapPulses).toBeGreaterThan(1)
    expect(clapSwitch({ ...good, bias: 0 }).clipped).toBe(true)
    expect(clapSwitch({ ...good, rf: 1000 }).clipped).toBe(true)
    expect(clapSwitch({ ...good, threshold: 2.7, gap: 0 }).speechPulses).toBeGreaterThan(0)
  })
})

describe('PID control', () => {
  it('droops, overshoots, settles and corrects as each term is added', () => {
    expect(simulateArm({ p: 20, i: 0, d: 0 }).error).toBeGreaterThan(20)
    expect(simulateArm({ p: 40, i: 0, d: 0 }).overshoot).toBeGreaterThan(40)
    expect(simulateArm({ p: 20, i: 0, d: 2 }).overshoot).toBeLessThan(2)
    expect(Math.abs(simulateArm({ p: 20, i: 40, d: 3 }).error)).toBeLessThan(.5)
    expect(Math.abs(simulateArm({ p: 20, i: 40, d: 3 }, { loadAt: 3, seconds: 6 }).error)).toBeLessThan(1)
  })
  it('heater: on-off swings, P stays low, PI reaches the target', () => {
    expect(simulateHeater('onoff', 5).swing).toBeGreaterThan(2)
    expect(simulateHeater('p', 5).average).toBeLessThan(45)
    expect(simulateHeater('pi', 5).average).toBeCloseTo(50, 0)
  })
})

describe('circuit board', () => {
  const vin: Track = { net: 'VIN', layer: 'top', width: .25, pts: [[1, 2], ...bend([1, 2], [5, 1])] }
  it('joins pads with copper', () => {
    expect(connected('VIN', [])).toBe(false)
    expect(connected('VIN', [vin, { net: 'VIN', layer: 'top', width: .25, pts: [[5, 1], [6, 0], [10, 0], [10, 2], [15, 2]] }])).toBe(true)
    expect(connected('GND', [], true)).toBe(true)
  })
  it('needs a via to change layer away from a pad', () => {
    const a: Track = { net: 'GATE', layer: 'top', width: .25, pts: [[12, 0], [12, 3], [6, 3], [6, 7]] }
    const b: Track = { net: 'GATE', layer: 'bottom', width: .25, pts: [[6, 7], [11, 7], [12, 8]] }
    expect(vias([a, b])).toEqual([{ net: 'GATE', at: [6, 7] }])
    expect(connected('GATE', [a, b])).toBe(true)
  })
  it('finds shorts on one layer but not between layers', () => {
    const led: Track = { net: 'LED', layer: 'top', width: .25, pts: [[3, 0], [3, 4]] }
    expect(clashes([vin, led]).length).toBe(1)
    expect(clashes([vin, { ...led, layer: 'bottom' }])).toEqual([])
    expect(clashes([{ ...vin, pts: [[0, 4], [3, 4]] }])[0].text).toContain('Power in −')
  })
  it('sizes tracks with IPC-2221', () => {
    // 2 A with a 10 °C rise needs about 0.78 mm on an outer layer.
    expect(trackWidth(2, 10)).toBeCloseTo(.78, 1)
    expect(trackRise(2, trackWidth(2, 10))).toBeCloseTo(10)
    expect(trackRise(2, .78, true)).toBeGreaterThan(40)
    expect(new Set(PADS.map(p => p.at.join())).size).toBe(PADS.length)
  })
})
