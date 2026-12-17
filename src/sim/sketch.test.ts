import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { parseSketch, runProgram, type PinState } from './sketch'

const BLINK = `
// Blink
const int ledPin = 13;
void setup() {
  pinMode(ledPin, OUTPUT);
}
void loop() {
  digitalWrite(ledPin, HIGH); /* on */
  delay(1000);
  digitalWrite(ledPin, LOW);
  delay(500);
}`

const BUTTON = `
const int buttonPin = 2;
const int ledPin = 13;
void setup() {
  pinMode(buttonPin, INPUT_PULLUP);
  pinMode(ledPin, OUTPUT);
}
void loop() {
  int state = digitalRead(buttonPin);
  if (state == LOW) {
    digitalWrite(ledPin, HIGH);
  } else {
    digitalWrite(ledPin, LOW);
  }
}`

function errorOf(src: string) {
  const r = parseSketch(src)
  if (r.ok) throw new Error('expected an error')
  return r.error
}

describe('parseSketch', () => {
  it('parses blink and button sketches', () => {
    expect(parseSketch(BLINK).ok).toBe(true)
    expect(parseSketch(BUTTON).ok).toBe(true)
  })

  it('understands LED_BUILTIN, else if, ++ and +=', () => {
    const r = parseSketch(`int n = 0;
void setup(){ pinMode(LED_BUILTIN, OUTPUT); }
void loop(){ n++; n += 2; if (n > 10) n = 0; else if (n == 3) digitalWrite(LED_BUILTIN, HIGH); else digitalWrite(13, LOW); delay(10); }`)
    expect(r.ok).toBe(true)
  })

  it('points at a wrong capital letter', () => {
    const e = errorOf('void setup() {\n  pinMode(13, OUTPUT);\n}\nvoid loop() {\n  digitalwrite(13, HIGH);\n}')
    expect(e.line).toBe(5)
    expect(e.message).toContain('"digitalwrite" should be "digitalWrite"')
  })

  it('reports a missing semicolon on the right line', () => {
    const e = errorOf('void setup() {\n  pinMode(13, OUTPUT)\n}\nvoid loop() {}')
    expect(e).toEqual({ line: 2, message: 'Missing ; at the end of this line.' })
  })

  it('reports undeclared variables', () => {
    expect(errorOf('void setup(){} void loop(){ digitalWrite(ledPin, HIGH); }').message).toContain('"ledPin" hasn\'t been declared')
  })

  it('reports a missing loop', () => {
    expect(errorOf('void setup() {}').message).toContain('loop')
  })

  it('rejects a bad pin mode', () => {
    expect(parseSketch('void setup(){pinMode(13, OUT);} void loop(){}').ok).toBe(false)
  })

  it('says when a feature is not supported yet', () => {
    expect(errorOf('void setup(){} void loop(){ for (;;) {} }').message).toContain('for loops')
  })
})

describe('runProgram', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('blinks pin 13 with the right timing', () => {
    const r = parseSketch(BLINK)
    if (!r.ok) throw new Error()
    let pins: Record<number, PinState> = {}
    const run = runProgram(r.program, { onPins: (p) => (pins = p) })
    expect(pins[13].high).toBe(true)
    vi.advanceTimersByTime(1001)
    expect(pins[13].high).toBe(false)
    vi.advanceTimersByTime(500)
    expect(pins[13].high).toBe(true)
    run.stop()
  })

  it('reads a button with INPUT_PULLUP: pressed reads LOW', () => {
    const r = parseSketch(BUTTON)
    if (!r.ok) throw new Error()
    let pressed = false
    let pins: Record<number, PinState> = {}
    const run = runProgram(r.program, { onPins: (p) => (pins = p), readInput: (pin) => (pin === 2 && pressed ? 0 : null) })
    vi.advanceTimersByTime(30)
    expect(pins[13].high).toBe(false)
    pressed = true
    vi.advanceTimersByTime(30)
    expect(pins[13].high).toBe(true)
    run.stop()
  })

  it('marks a pin dim when it toggles with no delay', () => {
    const r = parseSketch('void setup(){pinMode(13,OUTPUT);} void loop(){digitalWrite(13,HIGH); digitalWrite(13,LOW);}')
    if (!r.ok) throw new Error()
    let pins: Record<number, PinState> = {}
    const run = runProgram(r.program, { onPins: (p) => (pins = p) })
    vi.advanceTimersByTime(30)
    expect(pins[13].dim).toBe(true)
    run.stop()
  })
})
