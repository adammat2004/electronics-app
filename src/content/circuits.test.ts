import { describe, expect, it } from 'vitest'
import { parallel, series } from './circuits'

describe('series', () => {
  it('adds resistances and splits voltage in proportion', () => {
    const r = series(9, 100, 200)
    expect(r.totalOhms).toBe(300)
    expect(r.totalMilliamps).toBeCloseTo(30)
    expect(r.r1.volts).toBeCloseTo(3)
    expect(r.r2.volts).toBeCloseTo(6)
  })
})

describe('parallel', () => {
  it('gives each branch the full voltage and adds the currents', () => {
    const r = parallel(6, 200, 300)
    expect(r.totalOhms).toBeCloseTo(120)
    expect(r.r1.mA).toBeCloseTo(30)
    expect(r.r2.mA).toBeCloseTo(20)
    expect(r.totalMilliamps).toBeCloseTo(50)
    expect(r.r1.volts).toBe(6)
  })
})
