import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { parsePython, runPython } from './python'
import type { PinState } from './sketch'

const parse = (src: string) => {
  const r = parsePython(src)
  if (!r.ok) throw new Error(`line ${r.error.line}: ${r.error.message}`)
  return r.program
}
const errorOf = (src: string) => {
  const r = parsePython(src)
  if (r.ok) throw new Error('expected an error')
  return r.error
}

function run(src: string, opts: { input?: (p: number) => 0 | 1 | null; serial?: string[] } = {}) {
  let pins: Record<number, PinState> = {}
  let out = ''
  const warnings: string[] = []
  let error: string | null = null
  let done = false
  const r = runPython(parse(src), {
    onPins: (p) => (pins = p),
    onOutput: (t) => (out += t),
    onWarning: (w) => warnings.push(w),
    onError: (e) => (error = `${e.line}: ${e.message}`),
    onDone: () => (done = true),
    readInput: opts.input,
    readSerialLine: () => opts.serial?.shift() ?? null,
  })
  return { get pins() { return pins }, get out() { return out }, warnings, get error() { return error }, get done() { return done }, stop: r.stop }
}

describe('parsePython', () => {
  it('parses a gpiozero blink', () => {
    parse('from gpiozero import LED\nfrom time import sleep\n\nled = LED(17)\n\nwhile True:\n    led.on()\n    sleep(1)\n    led.off()\n    sleep(1)\n')
  })
  it('explains a missing colon', () => {
    expect(errorOf('while True\n    pass\n').message).toMatch(/colon/)
  })
  it('explains bad indentation', () => {
    expect(errorOf('x = 1\n    y = 2\n').message).toMatch(/indented/)
    expect(errorOf('if True:\n    a = 1\n  b = 2\n').message).toMatch(/line up/)
  })
  it('spots Arduino code', () => {
    expect(errorOf('void setup() {\n}\n').message).toMatch(/Arduino|Unexpected/)
  })
})

describe('runPython', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('blinks GPIO17', () => {
    const r = run('from gpiozero import LED\nfrom time import sleep\nled = LED(17)\nwhile True:\n    led.on()\n    sleep(1)\n    led.off()\n    sleep(1)\n')
    expect(r.pins[17].high).toBe(true)
    vi.advanceTimersByTime(1020)
    expect(r.pins[17].high).toBe(false)
    vi.advanceTimersByTime(1000)
    expect(r.pins[17].high).toBe(true)
    r.stop()
  })

  it('prints with Python formatting', () => {
    const r = run('x = 7\nprint("x is", x, 7 / 2, 4 / 2, 7 // 2, True)\nfor i in range(3):\n    print(i, end=",")\n')
    expect(r.out).toBe('x is 7 3.5 2.0 3 True\n0,1,2,')
    expect(r.done).toBe(true)
  })

  it('reads a button with the default pull-up', () => {
    let pressed = false
    const r = run('from gpiozero import LED, Button\nfrom time import sleep\nled = LED(17)\nbutton = Button(2)\nwhile True:\n    if button.is_pressed:\n        led.on()\n    else:\n        led.off()\n    sleep(0.05)\n', { input: (p) => (p === 2 && pressed ? 0 : null) })
    vi.advanceTimersByTime(100)
    expect(r.pins[17].high).toBe(false)
    pressed = true
    vi.advanceTimersByTime(100)
    expect(r.pins[17].high).toBe(true)
    r.stop()
  })

  it('runs when_pressed callbacks with pause()', () => {
    let pressed = false
    const r = run('from gpiozero import LED, Button\nfrom signal import pause\nled = LED(17)\nbutton = Button(2)\nbutton.when_pressed = led.toggle\npause()\n', { input: (p) => (p === 2 && pressed ? 0 : null) })
    vi.advanceTimersByTime(50)
    expect(r.pins[17].high).toBe(false)
    pressed = true
    vi.advanceTimersByTime(50)
    expect(r.pins[17].high).toBe(true)
    pressed = false
    vi.advanceTimersByTime(50)
    pressed = true
    vi.advanceTimersByTime(50)
    expect(r.pins[17].high).toBe(false)
    r.stop()
  })

  it('blinks in the background and sets PWM brightness', () => {
    const r = run('from gpiozero import LED, PWMLED\nfrom signal import pause\nled = LED(17)\nled.blink(0.5, 0.5)\nglow = PWMLED(18)\nglow.value = 0.5\npause()\n')
    vi.advanceTimersByTime(20)
    expect(r.pins[17].high).toBe(true)
    expect(r.pins[18].pwm).toBe(128)
    vi.advanceTimersByTime(520)
    expect(r.pins[17].high).toBe(false)
    r.stop()
  })

  it('supports RPi.GPIO', () => {
    const r = run('import RPi.GPIO as GPIO\nimport time\nGPIO.setmode(GPIO.BCM)\nGPIO.setup(17, GPIO.OUT)\nGPIO.output(17, GPIO.HIGH)\nprint(GPIO.input(17))\n')
    expect(r.pins[17].high).toBe(true)
    expect(r.out).toBe('1\n')
  })

  it('gives friendly runtime errors', () => {
    const r = run('from gpiozero import LED\nled = Led(17)\n')
    expect(r.error).toMatch(/Did you mean "LED"/)
    const r2 = run('t = 20\nprint("Temp: " + t)\n')
    expect(r2.error).toMatch(/str\(\)/)
    const r3 = run('led = LED(17)\n')
    expect(r3.error).toMatch(/from gpiozero import LED/)
  })

  it('reads lines from serial and handles functions and try/except', () => {
    const r = run('import serial\nser = serial.Serial("/dev/ttyACM0", 9600)\ndef hot(t):\n    return t > 25\nwhile True:\n    line = ser.readline().decode().strip()\n    try:\n        t = float(line)\n    except ValueError:\n        print("skip", line)\n        continue\n    if hot(t):\n        print("hot", t)\n    else:\n        print("ok", t)\n', { serial: ['21.5', 'hello', '30'] })
    vi.advanceTimersByTime(100)
    expect(r.out).toBe('ok 21.5\nskip hello\nhot 30.0\n')
    r.stop()
  })
})
