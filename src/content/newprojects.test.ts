import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { parseSketch, runProgram, type PinState } from '../sim/sketch'
import { parsePython, runPython } from '../sim/python'
import { pinObserver, remainingTask, type Evidence } from '../sim/observe'
import { BUZZER_COUNTER_SKETCH } from './buzzercounter'
import { CROSSING_SKETCH } from './crossing'
import { SHIFT_SKETCH } from './shiftreg'
import { PI_ALARM_SKETCH } from './pialarm'
import { PI_REACTION_SKETCH } from './pireaction'
import { TASKS } from './tasks'

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

/** Run a sketch with a button on pin 2, pressing it during the given windows (ms). */
function arduino(id: string, src: string, presses: [number, number][], ms: number) {
  const r = parseSketch(src)
  if (!r.ok) throw new Error(`line ${r.error.line}: ${r.error.message}`)
  const evidence: Evidence = {}
  const observe = pinObserver(id, (k) => (evidence[k] = true))
  let pins: Record<number, PinState> = {}
  let error: string | null = null
  const t0 = Date.now()
  const pressed = () => presses.some(([a, b]) => Date.now() - t0 >= a && Date.now() - t0 < b)
  const run = runProgram(r.program, {
    onPins: (p) => { pins = p; observe(p, pressed(), 21) },
    readInput: (pin) => (pin === 2 && pressed() ? 0 : null),
    onError: (e) => (error = `${e.line}: ${e.message}`),
  })
  vi.advanceTimersByTime(ms)
  run.stop()
  return { pins, evidence, error }
}

function python(id: string, src: string, presses: [number, number][], ms: number) {
  const r = parsePython(src)
  if (!r.ok) throw new Error(`line ${r.error.line}: ${r.error.message}`)
  const evidence: Evidence = {}
  const observe = pinObserver(id, (k) => (evidence[k] = true))
  let out = ''
  let error: string | null = null
  const t0 = Date.now()
  const pressed = () => presses.some(([a, b]) => Date.now() - t0 >= a && Date.now() - t0 < b)
  const run = runPython(r.program, {
    onPins: (p) => observe(p, pressed(), 21),
    onOutput: (t) => (out += t),
    onError: (e) => (error = `${e.line}: ${e.message}`),
    readInput: (pin) => (pin === 2 && pressed() ? 0 : null),
  })
  vi.advanceTimersByTime(ms)
  run.stop()
  return { out, evidence, error }
}

const measure = (evidence: Evidence, serial = '') => ({ evidence, inputChanged: false, serial, lcdText: '' })
const solution = (id: string) => TASKS[id].at(-1)!.solution!

describe('new projects run in the simulator', () => {
  it('buzzer counter counts presses and beeps', () => {
    const { evidence, error } = arduino('buzzer-counter', BUZZER_COUNTER_SKETCH, [[100, 200], [800, 900]], 1500)
    expect(error).toBeNull()
    expect(remainingTask('buzzer-counter', false, measure(evidence))).toBeNull()
    expect(remainingTask('buzzer-counter', true, measure(evidence))).not.toBeNull()
    const better = arduino('buzzer-counter', solution('buzzer-counter'), [[100, 200], [800, 900]], 1500)
    expect(remainingTask('buzzer-counter', true, measure(better.evidence))).toBeNull()
  })

  it('crossing waits for the button, then runs amber and red', () => {
    const idle = arduino('crossing', CROSSING_SKETCH, [], 6000)
    expect(idle.evidence.amber).toBeFalsy()
    const { evidence, error } = arduino('crossing', CROSSING_SKETCH, [[500, 700]], 6000)
    expect(error).toBeNull()
    expect(remainingTask('crossing', false, measure(evidence))).toBeNull()
    const uk = arduino('crossing', solution('crossing'), [[500, 700]], 12000)
    expect(remainingTask('crossing', true, measure(uk.evidence))).toBeNull()
  })

  it('shift register counts, and the chaser walks one bit', () => {
    const { evidence, pins, error } = arduino('shift-register', SHIFT_SKETCH, [], 1100)
    expect(error).toBeNull()
    expect(pins[11].shift).toBe(4)
    expect(remainingTask('shift-register', false, measure(evidence))).toBeNull()
    const chase = arduino('shift-register', solution('shift-register'), [], 1000)
    expect(remainingTask('shift-register', true, measure(chase.evidence))).toBeNull()
  })

  it('pi reaction game plays three rounds', () => {
    const presses: [number, number][] = [[4500, 4700], [9500, 9700], [14500, 14700]]
    const { out, error } = python('pi-reaction', PI_REACTION_SKETCH, presses, 16000)
    expect(error).toBeNull()
    expect(out).toMatch(/Best: \d+ ms/)
    const avg = python('pi-reaction', solution('pi-reaction'), presses, 16000)
    expect(avg.out).toMatch(/Average: \d+ ms/)
  })

  it('pi alarm arms, sounds and re-arms', () => {
    const { out, evidence, error } = python('pi-alarm', PI_ALARM_SKETCH, [[4000, 5000]], 9000)
    expect(error).toBeNull()
    expect(out).toContain('Armed')
    expect(evidence.buzz).toBe(true)
    expect(remainingTask('pi-alarm', false, measure(evidence, out))).toBeNull()
    const warn = python('pi-alarm', solution('pi-alarm'), [[4000, 9000]], 10000)
    expect(warn.error).toBeNull()
    expect(remainingTask('pi-alarm', true, measure(warn.evidence, warn.out))).toBeNull()
  })
})
