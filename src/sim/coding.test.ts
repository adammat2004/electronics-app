import { describe, expect, it } from 'vitest'
import { judge, runInstantly, withValue } from './coding'
import { parseSketch } from './sketch'
import { parsePython } from './python'

const py = (code: string, inputs?: string[]) => {
  const r = runInstantly('python', code, { inputs })
  return r.error ? `${r.out}! ${r.error.line}: ${r.error.message}` : r.out.trimEnd()
}
const cpp = (body: string, rest = '') => {
  const r = runInstantly('cpp', `void setup() { Serial.begin(9600);\n${body}\n}\nvoid loop() {}\n${rest}`)
  return r.error ? `${r.out}! ${r.error.line}: ${r.error.message}` : r.out.trimEnd().replace(/\n/g, ' ')
}

describe('Python for beginners', () => {
  it('has dictionaries', () => {
    expect(py('d = {"a": 1}\nd["b"] = 2\nd["a"] += 5\nfor k, v in d.items():\n    print(k, v)\nprint(d, len(d), "b" in d, d.get("z", 0))')).toBe("a 6\nb 2\n{'a': 6, 'b': 2} 2 True 0")
    expect(py('d = {"a": 1}\nprint(d["b"])')).toContain("KeyError: There is no 'b'")
  })
  it('has tuples, swapping and slices', () => {
    expect(py('a, b = 1, 2\na, b = b, a\nprint(a, b, (1, "x"), (3,))\nx = [1, 2, 3, 4]\nprint(x[1:3], x[:2], x[-2:], "hello"[::-1])')).toBe("2 1 (1, 'x') (3,)\n[2, 3] [1, 2] [3, 4] olleh")
    expect(py('a, b = [1, 2, 3]')).toContain('ValueError')
    expect(py('t = (1, 2)\nt[0] = 5')).toContain('can’t be changed')
  })
  it('has list tools and comprehensions', () => {
    expect(py('x = [3, 1, 2]\nx.sort()\nx.insert(0, 9)\nx.remove(2)\nprint(x, sorted(x, reverse=True), [n * 2 for n in x if n > 1])\nfor i, v in enumerate(["a", "b"]):\n    print(i, v)\nprint("-".join(["a", "b"]))')).toBe('[9, 1, 3] [9, 3, 1] [18, 6]\n0 a\n1 b\na-b')
  })
  it('gives functions defaults, named inputs and their own variables', () => {
    expect(py('def f(a, b=2):\n    return a * b\nprint(f(5), f(5, 3), f(b=4, a=1))')).toBe('10 15 4')
    expect(py('def f(a):\n    return a\nf()')).toContain('a is missing')
    expect(py('n = 1\ndef f():\n    n = 5\nf()\nprint(n)')).toBe('1')
    expect(py('n = 1\ndef f():\n    global n\n    n += 1\nf()\nprint(n)')).toBe('2')
    expect(py('n = 1\ndef f():\n    n = n + 1\nf()')).toContain('3: UnboundLocalError')
  })
  it('asks questions', () => {
    expect(py('a = int(input("A? "))\nprint(a + 1)', ['4'])).toBe('A? 5')
    expect(py('print(input("A? ") * 2)')).toBe('A?')
    expect(py('x = "5"\nprint(x > 3)')).toContain('Can’t compare text with a number')
  })
  it('raises, catches and asserts', () => {
    expect(py('try:\n    raise ValueError("too hot")\nexcept ValueError as e:\n    print(f"Problem: {e}")')).toBe('Problem: too hot')
    expect(py('assert 1 == 2, "nope"')).toContain('AssertionError: nope')
    expect(py('print("on" if 2 > 1 else "off", round(2.5), round(3.5))')).toBe('on 2 4')
  })
  it('explains = used for ==', () => {
    const r = parsePython('if x = 5:\n    pass')
    expect(!r.ok && r.error.message).toContain('Use == to compare')
  })
})

describe('C++ for beginners', () => {
  it('has break, continue, do and switch', () => {
    expect(cpp('for (int i = 0; i < 9; ++i) { if (i == 1) continue; if (i == 4) break; Serial.println(i); }')).toBe('0 2 3')
    expect(cpp('int n = 9; do { Serial.println(n); n++; } while (n < 5);')).toBe('9')
    expect(cpp('for (int i = 1; i < 4; i++) { switch (i) { case 1: Serial.println("one"); break; case 2: Serial.println("two"); default: Serial.println("other"); } }')).toBe('one two other other')
  })
  it('keeps symbols in quotes as text', () => {
    expect(cpp('Serial.print("-"); Serial.print("("); Serial.print("}"); Serial.print("!");')).toBe('-(}!')
  })
  it('explains = used for == and a stray break', () => {
    const a = parseSketch('void setup() {\n int x = 1;\n if (x = 5) {}\n}\nvoid loop() {}')
    expect(!a.ok && a.error).toMatchObject({ line: 3, message: expect.stringContaining('Use == to compare') })
    const b = parseSketch('void setup() { break; }\nvoid loop() {}')
    expect(b.ok).toBe(false)
  })
})

describe('marking', () => {
  it('stops a loop that never ends', () => {
    expect(runInstantly('python', 'while True:\n    print("x")').done).toBe(false)
    expect(runInstantly('cpp', 'void setup() { while (true) { int x = 1; } }\nvoid loop() {}').error).toBeNull()
  })
  it('presses the button and watches the pin', () => {
    const sketch = (body: string, setup = '') => `volatile int n = 0;\nvoid hit() { n++; analogWrite(9, n); }\nvoid setup() { pinMode(2, INPUT_PULLUP); ${setup} }\nvoid loop() { ${body} }`
    const held: [number, number][] = [[100, 150], [1200, 1250]]
    const isr = runInstantly('cpp', sketch('delay(5000);', 'attachInterrupt(digitalPinToInterrupt(2), hit, FALLING);'), { pin: 9, held, ms: 3000 })
    expect(isr.changes.map(c => c.level)).toEqual([1, 2])
    expect(Math.abs(isr.changes[0].at - 100)).toBeLessThan(10)
    expect(runInstantly('cpp', sketch('if (digitalRead(2) == LOW) hit(); delay(500);'), { pin: 9, held, ms: 3000 }).changes).toEqual([])
  })
  it('checks brightness and analog readings', () => {
    const code = 'void setup() {}\nvoid loop() { analogWrite(9, analogRead(A0) / 4); delay(100); analogWrite(9, 0); delay(100); }'
    expect(judge('cpp', code, [{ pin: 9, analog: { 14: 800 }, levels: [200, 0, 200], at: [[50, 200], [150, 0]], say: '' }]).ok).toBe(true)
    expect(judge('cpp', code, [{ pin: 9, analog: { 14: 400 }, levels: [200], say: 'x' }])).toEqual({ ok: false, message: 'x' })
  })
  it('changes where a variable starts, and nothing else', () => {
    expect(withValue('temp = 5\nif temp == 5:\n    temp = 6', 'python', 'temp', '9')).toBe('temp = 9\nif temp == 5:\n    temp = 6')
    expect(withValue('int a[] = {1, 2};\nint b = 3;', 'cpp', 'a', '{7}')).toBe('int a[] = {7};\nint b = 3;')
    expect(withValue('x = 1', 'python', 'y', '2')).toBeNull()
  })
  it('accepts any working answer and says what went wrong', () => {
    const tests = [{ vars: { n: '4' }, out: 'even', say: 'Four is even.' }]
    expect(judge('python', 'n = 1\nprint("odd" if n % 2 else "even")', tests).ok).toBe(true)
    expect(judge('python', 'n = 1\nprint("odd")', tests)).toEqual({ ok: false, message: 'With n = 4: Four is even.', expected: 'even', got: 'odd' })
  })
})
