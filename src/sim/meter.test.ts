import { expect, test } from 'vitest'
import { EXAMPLES } from '../content/experiments'
import { measure } from './meter'

const [divider, led] = EXAMPLES.map(e => e.parts)
const high = { pins: { D13: 'HIGH' } } as const

test('the meter follows breadboard nodes and ignores unconnected holes', () => {
  const reading = measure(divider)
  expect(reading.warning).toBeNull()
  expect(reading.voltage('f12')).toBeCloseTo(2.5)
  expect(reading.voltage('uno:A0')).toBeCloseTo(2.5)
  expect(reading.voltage('a12')).toBeNull()
  expect(reading.total).toBeCloseTo(.25)
})

test('changing or loading the divider changes the measured voltage', () => {
  const changed = divider.map(p => p.id === 'upper' ? { ...p, ohms: 1000 } : p)
  expect(measure(changed).voltage('f12')).toBeCloseTo(50 / 11)
  const loaded = measure([...divider, { id: 'load', kind: 'resistor', legs: ['h12','h18'], ohms: 10000 }])
  expect(loaded.voltage('f12')).toBeCloseTo(5 / 3)
  expect(loaded.currents.get('load')).toBeCloseTo(1 / 6)
})

test('a forward LED conducts only when its output is high', () => {
  expect(measure(led).total).toBe(0)
  expect(measure(led, {pins: {D13: 'LOW'}}).total).toBe(0)
  const on = measure(led, high)
  expect(on.currents.get('light')).toBeCloseTo(3000 / 220.1)
  expect(on.voltage('b6')).toBeCloseTo(2)
  expect(measure(led.map(p => p.kind === 'led' ? {...p, legs: [...p.legs].reverse()} : p), high).total).toBe(0)
})

test('shorts and excessive diode or digital output currents produce warnings', () => {
  expect(measure([{id:'short', kind:'wire', legs:['uno:5V', 'uno:GND']}]).warning).toContain('Direct connection')
  expect(measure([{id:'led', kind:'led', legs:['uno:5V', 'uno:GND']}]).warning).toContain('Excess diode')
  expect(measure([{id:'r', kind:'resistor', legs:['uno:D13', 'uno:GND'], ohms:220}], high).warning).toContain('20 mA')
})

test('dial position controls the wiper voltage', () => {
  const reading = measure([{id:'dial', kind:'pot', legs:['uno:GND', 'f7', 'uno:5V']}], {pot:.25})
  expect(reading.voltage('j7')).toBeCloseTo(1.25)
})
