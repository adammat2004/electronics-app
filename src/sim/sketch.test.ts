import { describe, expect, it } from 'vitest'
import { parseSketch } from './sketch'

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

describe('parseSketch', () => {
  it('parses the blink sketch with a global constant', () => {
    const r = parseSketch(BLINK)
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.program.setup).toEqual([{ kind: 'pinMode', pin: 13, mode: 'OUTPUT', line: 5 }])
    expect(r.program.loop.map((o) => o.kind)).toEqual(['digitalWrite', 'delay', 'digitalWrite', 'delay'])
    expect(r.program.loop[3]).toMatchObject({ kind: 'delay', ms: 500, line: 11 })
  })

  it('understands LED_BUILTIN', () => {
    const r = parseSketch('void setup(){pinMode(LED_BUILTIN, OUTPUT);} void loop(){digitalWrite(LED_BUILTIN, HIGH);}')
    expect(r.ok && r.program.setup[0]).toMatchObject({ pin: 13 })
  })

  it('reports an unknown statement with its line', () => {
    const r = parseSketch('void setup() {\n  pinMode(13, OUTPUT);\n}\nvoid loop() {\n  digitalwrite(13, HIGH);\n}')
    expect(r.ok).toBe(false)
    if (r.ok) return
    expect(r.error.line).toBe(5)
    expect(r.error.message).toContain('digitalwrite')
  })

  it('reports a missing loop function', () => {
    const r = parseSketch('void setup() {}')
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.error.message).toContain('loop')
  })

  it('rejects a bad pin mode', () => {
    const r = parseSketch('void setup(){pinMode(13, OUT);} void loop(){}')
    expect(r.ok).toBe(false)
  })
})
