import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GAUGE_SKETCH, LAMP_SKETCH, PARKING_SKETCH, ROVER_SKETCH, SECURITY_SKETCH, TURNTABLE_SKETCH } from '../content/kitsketches'
import { echoMicros, esp32Tmp36Reading } from './analog'
import type { OledView } from './oled'
import { ARENA, BOXES, ROVER_R, ROVER_START, driveRover, rangeAhead, wheels } from './rover'
import { parseSketch, runProgram, type PinState } from './sketch'

function start(src: string, extra: Partial<Parameters<typeof runProgram>[1]> = {}) {
  const parsed = parseSketch(src)
  if (!parsed.ok) throw new Error(`line ${parsed.error.line}: ${parsed.error.message}`)
  const seen = { pins: {} as Record<number, PinState>, serial: '', oled: null as OledView | null, error: '', warnings: [] as string[], serving: false }
  const runner = runProgram(parsed.program, {
    onPins: p => { seen.pins = p },
    onSerial: t => { seen.serial += t },
    onOled: v => { seen.oled = v },
    onError: e => { seen.error = e.message },
    onWarning: w => { if (w) seen.warnings.push(w) },
    onServing: v => { seen.serving = v },
    ...extra,
  })
  return { seen, runner }
}

describe('kit projects', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('parking sensor reads the distance and beeps', () => {
    let cm = 20
    const { seen, runner } = start(PARKING_SKETCH, { readPulse: (pin, fired) => pin === 6 && fired.has(7) ? echoMicros(cm) : null })
    vi.advanceTimersByTime(500)
    expect(seen.serial).toMatch(/Distance: (19\.\d|20\.\d) cm/)
    cm = 300
    vi.advanceTimersByTime(2000)
    expect(seen.serial).toMatch(/(29\d|30\d)\.\d cm/)
    expect(seen.error).toBe('')
    runner.stop()
  })

  it('security light holds the relay on after the last movement', () => {
    let motion: 0 | 1 = 1
    const { seen, runner } = start(SECURITY_SKETCH, { readInput: pin => pin === 2 ? motion : null, readAnalog: () => 100 })
    vi.advanceTimersByTime(200)
    expect(seen.pins[7].high).toBe(true)
    motion = 0
    vi.advanceTimersByTime(1500)
    expect(seen.pins[7].high).toBe(true)
    vi.advanceTimersByTime(800)
    expect(seen.pins[7].high).toBe(false)
    expect(seen.error).toBe('')
    runner.stop()
  })

  it('turntable moves 256 steps between photos', () => {
    const { seen, runner } = start(TURNTABLE_SKETCH)
    // 256 steps at 12 turns a minute take 625 ms.
    vi.advanceTimersByTime(500 + 625 + 100)
    expect(seen.error).toBe('')
    expect(seen.pins[8].steps).toBe(256)
    expect(seen.serial).toContain('Photo 2')
    runner.stop()
  })

  it('OLED gauge draws a number that follows the knob', () => {
    let value = 512
    const { seen, runner } = start(GAUGE_SKETCH, { readAnalog: () => value, i2c: a => a === 0x3c })
    vi.advanceTimersByTime(200)
    expect(seen.oled?.text).toContain('50%')
    const half = seen.oled!.bits.filter(Boolean).length
    value = 1023
    vi.advanceTimersByTime(200)
    expect(seen.oled?.text).toContain('100%')
    expect(seen.oled!.bits.filter(Boolean).length).toBeGreaterThan(half)
    expect(seen.error).toBe('')
    runner.stop()
  })

  it('Wi-Fi lamp serves pages and switches the pin', async () => {
    const { seen, runner } = start(LAMP_SKETCH, { board: 'esp32', readAnalog: () => esp32Tmp36Reading(22) })
    await vi.advanceTimersByTimeAsync(5000)
    expect(seen.error).toBe('')
    expect(seen.serving).toBe(true)
    const get = async (path: string) => {
      const reply = runner.request(path)!
      await vi.advanceTimersByTimeAsync(100)
      return reply
    }
    expect((await get('/')).body).toMatch(/Temperature: 2[12]\.\d C/)
    expect((await get('/on')).body).toContain('lamp is ON')
    expect(seen.pins[26].high).toBe(true)
    await get('/off')
    expect(seen.pins[26].high).toBe(false)
    expect((await get('/nope')).status).toBe(404)
    runner.stop()
  })

  it('rover explores for a minute without driving into anything', () => {
    let robot = ROVER_START
    const { seen, runner } = start(ROVER_SKETCH, { readPulse: (pin, fired) => pin === 11 && fired.has(12) ? echoMicros(rangeAhead(robot)) : null })
    let stuck = 0, travelled = 0
    for (let i = 0; i < 3000; i++) {
      vi.advanceTimersByTime(20)
      const before = robot
      robot = driveRover(robot, seen.pins, .02)
      travelled += Math.hypot(robot.x - before.x, robot.y - before.y)
      if (robot.stuck) stuck++
    }
    expect(seen.error).toBe('')
    expect(travelled).toBeGreaterThan(300)
    expect(stuck).toBeLessThan(150)
    runner.stop()
  })
})

describe('rover', () => {
  const pins = (left: number, right: number): Record<number, PinState> => {
    const out = (high: boolean): PinState => ({ mode: 'OUTPUT', high })
    return {
      5: { ...out(true), pwm: Math.abs(left) }, 7: out(left > 0), 8: out(left < 0),
      6: { ...out(true), pwm: Math.abs(right) }, 9: out(right > 0), 10: out(right < 0),
    }
  }
  it('works out wheel directions from the driver pins', () => {
    expect(wheels(pins(255, 255))).toEqual({ left: 1, right: 1 })
    expect(wheels(pins(-255, 255)).left).toBe(-1)
    expect(wheels({})).toEqual({ left: 0, right: 0 })
  })
  it('spins right when the left wheel leads and stays inside the room', () => {
    expect(driveRover(ROVER_START, pins(200, -200), .1).heading).toBeGreaterThan(ROVER_START.heading)
    let r = ROVER_START
    for (let i = 0; i < 2000; i++) r = driveRover(r, pins(255, 255), .02)
    expect(r.x).toBeGreaterThanOrEqual(ROVER_R - .01)
    expect(r.x).toBeLessThanOrEqual(ARENA.w - ROVER_R + .01)
    expect(BOXES.length).toBeGreaterThan(0)
  })
})

describe('new Arduino features', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())
  const serialOf = (body: string, globals = '') => {
    const { seen, runner } = start(`${globals}\nvoid setup(){ Serial.begin(9600); ${body} } void loop(){ delay(100); }`)
    vi.advanceTimersByTime(50)
    runner.stop()
    return seen
  }
  it('joins text', () => {
    expect(serialOf('String s = "a"; s += 5; s += "b" + String(2.5, 1); Serial.println(s);').serial).toContain('a5b2.5')
  })
  it('uses constants declared before an object', () => {
    expect(serialOf('m.setSpeed(10); Serial.print("ok");', '#include <Stepper.h>\nconst int n = 2048;\nStepper m(n, 8, 10, 9, 11);')).toMatchObject({ serial: 'ok', error: '' })
  })
  it('gives 0 when no echo returns', () => {
    expect(serialOf('pinMode(6, INPUT); Serial.print(pulseIn(6, HIGH, 1000));').serial).toBe('0')
  })
})
