import { expect, test } from 'vitest'
import { flashlight } from './flashlight'
import { gateOut, halfAdder, nibble } from './logic'
import { response, sample } from './filter'
import { cameraFrame, track, GOAL_RULE, DEFAULT_RULE, testRule, evaluateRule, trackingScript } from './vision'

test('two parallel LEDs double supply current without changing brightness', () => {
  const one = { closed: true, reversed: false, resistance: 470, parallel: false }
  const both = flashlight({ ...one, parallel: true })
  expect(both.total).toBeCloseTo(2000 / 470)
  expect(both.brightness).toBe(flashlight(one).brightness)
  expect(flashlight({...one, reversed:true}).total).toBe(0)
  expect(flashlight({...one, closed:false}).total).toBe(0)
})

test('a low-pass filter has 45 degrees of phase lag at cutoff', () => {
  const circuit = {resistance:10000, capacitance:100, load:false, buffer:false}
  const passive = response(circuit)
  expect(passive.cutoff).toBeCloseTo(159.155)
  expect(passive.tone(passive.cutoff).phase).toBeCloseTo(-Math.PI / 4)
  expect(passive.tone(passive.cutoff).magnitude).toBeCloseTo(Math.SQRT1_2)
  const direct = sample(response({...circuit,capacitance:0}),.037)
  expect(direct.output).toBeCloseTo(direct.input)
  const loaded = response({...circuit, load:true})
  expect(loaded.dcGain).toBe(.5)
  expect(loaded.cutoff).toBeCloseTo(2 * passive.cutoff)
  expect(response({...circuit, load:true, buffer:true}).signal).toEqual(passive.signal)
})

const thresholds = {low:100, high:125, minArea:150}
test('pixel tracking rejects tiny dots and detects the moving and distant ball', () => {
  for (const pos of [0,50,100]) {
    const frame = cameraFrame(pos, false)
    const result = track(frame, thresholds)
    expect(result.objects).toHaveLength(1)
    expect(result.target?.x).toBeCloseTo(32 + 2.56 * pos)
    expect(track(frame, {...thresholds, minArea:1}).objects).toHaveLength(4)
  }
  expect(track(cameraFrame(50,true),thresholds).target).toBeUndefined()
  expect(track(cameraFrame(50,false,true),thresholds).target?.x).toBeCloseTo(160)
})

test('the exported Python rule agrees with the centre-zone exercise', () => {
  expect(testRule(DEFAULT_RULE)).toBeTruthy()
  expect(testRule(GOAL_RULE)).toBeNull()
  expect(evaluateRule('print(x)',160).error).toBeTruthy()
  expect(trackingScript(thresholds,GOAL_RULE)).toContain('led.value = bool(' + GOAL_RULE + ')')
})

test('logic gates and the half adder', () => {
  expect([[0, 0], [0, 1], [1, 0], [1, 1]].map(([a, b]) => +gateOut('XOR', !!a, !!b))).toEqual([0, 1, 1, 0])
  expect([[0, 0], [0, 1], [1, 0], [1, 1]].map(([a, b]) => +gateOut('NAND', !!a, !!b))).toEqual([1, 1, 1, 0])
  expect(halfAdder(true, true)).toEqual({ sum: false, carry: true })
  expect(nibble(11).map((b) => +b.on).join('')).toBe('1011')
})
