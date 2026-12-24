import { expect, test } from 'vitest'
import { bestPoint, boardNoise, december, panelCurrent, pickup, switching, withLoad, type Quiet } from './field'

test('the panel matches its label, and its sweet spot moves with the light', () => {
  expect(panelCurrent(0, 1)).toBeCloseTo(1.2)
  expect(panelCurrent(21.6, 1)).toBeCloseTo(0)
  expect(bestPoint(1).watts).toBeCloseTo(20, 0)
  expect(withLoad(16, 1).watts / bestPoint(1).watts).toBeGreaterThan(.98)
  expect(withLoad(16, .2).watts / bestPoint(.2).watts).toBeLessThan(.5)
})

test('December decides the size of the panel and battery', () => {
  const base = { panel: 30, tilt: 65, mppt: false, shade: false, usable: 72, load: 14.4 }
  expect(december(base)).toMatchObject({ off: 0 })
  expect(december(base).lowest).toBeGreaterThan(15)
  expect(december({ ...base, usable: 42 }).off).toBeGreaterThan(0)
  expect(december({ ...base, tilt: 0 }).harvest).toBeLessThan(14.4)
  expect(december({ ...base, shade: true }).harvest).toBeLessThan(21.6)
  expect(december({ ...base, shade: true, panel: 50 }).lowest).toBeGreaterThan(15)
})

test('no filter can rescue a shared ground, and a shield joined at both ends is worse', () => {
  const good: Quiet = { ground: 'star', motorCap: true, supply: 'both', cable: 'twisted', shield: 'one', filter: true, gate: 220 }
  expect(boardNoise(good).total).toBeLessThan(4.9)
  expect(boardNoise({ ...good, filter: false }).total).toBeGreaterThan(4.9)
  expect(boardNoise({ ...good, ground: 'shared' }).total).toBeGreaterThan(70)
  expect(boardNoise({ ...good, shield: 'both' }).parts.cable).toBeGreaterThan(boardNoise(good).parts.cable)
  expect(pickup(40, 1, true)).toBeLessThan(5)
})

test('only a middling gate resistor passes both limits', () => {
  const fine = [10, 47, 220, 1000].filter(g => switching(g).over <= 0 && switching(g).watts <= .5)
  expect(fine).toEqual([220])
})
