import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { parseSketch, runProgram, type LcdView, type PinState } from './sketch'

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
    expect(errorOf('struct S; void setup(){} void loop(){}').message).toContain('struct')
    expect(errorOf('void setup(){ Serial.Println(1); } void loop(){}').message).toContain('Serial.println')
    expect(errorOf('void setup(){ int x = "hi"; } void loop(){}').message).toContain('text')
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

describe('loops and PWM', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('fades with a for loop and analogWrite', () => {
    const r = parseSketch(`const int led = 9;
void setup() { pinMode(led, OUTPUT); }
void loop() {
  for (int b = 0; b <= 255; b += 5) { analogWrite(led, b); delay(10); }
}`)
    if (!r.ok) throw new Error(r.error.message)
    let pins: Record<number, PinState> = {}
    const run = runProgram(r.program, { onPins: (p) => (pins = p) })
    vi.advanceTimersByTime(105)
    expect(pins[9].pwm).toBe(50)
    run.stop()
  })

  it('runs while loops', () => {
    const r = parseSketch(`int n = 0;
void setup() { pinMode(13, OUTPUT); }
void loop() { while (n < 3) { n++; delay(5); } digitalWrite(13, HIGH); delay(1000); }`)
    if (!r.ok) throw new Error(r.error.message)
    let pins: Record<number, PinState> = {}
    const run = runProgram(r.program, { onPins: (p) => (pins = p) })
    vi.advanceTimersByTime(9)
    expect(pins[13]?.high).toBeFalsy()
    vi.advanceTimersByTime(10)
    expect(pins[13].high).toBe(true)
    run.stop()
  })

  it('warns when analogWrite is used on a pin without PWM', () => {
    const r = parseSketch('void setup(){pinMode(13,OUTPUT);} void loop(){analogWrite(13, 200); delay(100);}')
    if (!r.ok) throw new Error()
    const warnings: string[] = []
    const run = runProgram(r.program, { onPins: () => {}, onWarning: (w) => warnings.push(w) })
    expect(warnings.some((w) => w.includes("can't do PWM"))).toBe(true)
    run.stop()
  })
})

describe('analog, maths and serial', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  const runWith = (src: string, analog: (pin: number) => number | null, ms = 50) => {
    const r = parseSketch(src)
    if (!r.ok) throw new Error(r.error.message)
    let out = ''
    let pins: Record<number, PinState> = {}
    const warnings: string[] = []
    const run = runProgram(r.program, { onPins: (p) => (pins = p), readAnalog: analog, onSerial: (t) => (out += t), onWarning: (w) => warnings.push(w) })
    vi.advanceTimersByTime(ms)
    run.stop()
    return { out, pins, warnings }
  }

  it('reads A0 and prints it', () => {
    const { out } = runWith('void setup(){ Serial.begin(9600); } void loop(){ int v = analogRead(A0); Serial.print("v="); Serial.println(v); delay(1000); }', (p) => (p === 14 ? 512 : null))
    expect(out).toBe('v=512\n')
  })

  it('does float maths and prints two decimals', () => {
    const { out } = runWith('void setup(){ Serial.begin(9600); float volts = 512 * (5.0 / 1023.0); Serial.println(volts); Serial.println(volts, 1); int half = 7 / 2; Serial.println(half); } void loop(){ delay(1000); }', () => null)
    expect(out).toBe('2.50\n2.5\n3\n')
  })

  it('maps and constrains', () => {
    const { pins } = runWith('void setup(){ pinMode(9, OUTPUT); } void loop(){ int b = map(analogRead(A0), 0, 1023, 0, 255); analogWrite(9, constrain(b, 0, 200)); delay(10); }', () => 1023)
    expect(pins[9].pwm).toBe(200)
  })

  it('warns about printing before Serial.begin and floating analog pins', () => {
    const { warnings } = runWith('void setup(){ Serial.println(analogRead(A1)); } void loop(){ delay(1000); }', () => null)
    expect(warnings.join(' ')).toMatch(/Serial.begin/)
    expect(warnings.join(' ')).toMatch(/A1 isn't connected/)
  })
})

describe('servos, tone and the preprocessor', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('moves a servo from a potentiometer', () => {
    const r = parseSketch(`#include <Servo.h>
#define POT A0
Servo dial;
void setup() { dial.attach(9); }
void loop() {
  int angle = map(analogRead(POT), 0, 1023, 0, 180);
  dial.write(angle);
  delay(15);
}`)
    if (!r.ok) throw new Error(r.error.message)
    let pins: Record<number, PinState> = {}
    const run = runProgram(r.program, { onPins: (p) => (pins = p), readAnalog: () => 1023 })
    vi.advanceTimersByTime(40)
    expect(pins[9].servo).toBe(180)
    run.stop()
  })

  it('explains servo mistakes', () => {
    expect(errorOf('Servo s; void setup(){ s.Write(5); } void loop(){}').message).toContain('s.write')
    expect(errorOf('void setup(){ Servo s; } void loop(){}').message).toContain('top of the sketch')
    expect(errorOf('#include <FastLED.h>\nvoid setup(){} void loop(){}').message).toContain('FastLED.h')
  })

  it('plays a tone', () => {
    const r = parseSketch('void setup(){ tone(8, 440, 100); } void loop(){ delay(1000); }')
    if (!r.ok) throw new Error(r.error.message)
    let pins: Record<number, PinState> = {}
    const run = runProgram(r.program, { onPins: (p) => (pins = p) })
    expect(pins[8].tone).toBe(440)
    vi.advanceTimersByTime(150)
    expect(pins[8].tone).toBeUndefined()
    run.stop()
  })
})

const WEATHER = `#include <Wire.h>
#include <LiquidCrystal_I2C.h>
#include <Adafruit_BME280.h>

LiquidCrystal_I2C lcd(0x27, 16, 2);
Adafruit_BME280 bme;

void setup() {
  Serial.begin(9600);
  lcd.init();
  lcd.backlight();
  if (!bme.begin(0x76)) {
    lcd.print("No sensor!");
    while (1);
  }
}

void loop() {
  float t = bme.readTemperature();
  float hPa = bme.readPressure() / 100.0;
  lcd.setCursor(0, 0);
  lcd.print("Temp ");
  lcd.print(t, 1);
  lcd.print(" C");
  lcd.setCursor(0, 1);
  lcd.print(hPa, 0);
  lcd.print(" hPa");
  delay(1000);
}`

describe('I2C libraries: LCD and BME280', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('shows BME280 readings on the LCD', () => {
    const r = parseSketch(WEATHER)
    if (!r.ok) throw new Error(r.error.message)
    let lcd: LcdView | null = null
    const run = runProgram(r.program, { onPins: () => {}, onLcd: (_n, v) => (lcd = v), readEnv: () => ({ temperature: 19.26, humidity: 50, pressure: 100_870 }) })
    vi.advanceTimersByTime(20)
    expect(lcd!.lines).toEqual(['Temp 19.3 C     ', '1009 hPa        '])
    expect(lcd!.backlight).toBe(true)
    expect(lcd!.connected).toBe(true)
    run.stop()
  })

  it('reports a missing sensor and a wrong address', () => {
    const r = parseSketch(WEATHER.replace('bme.begin(0x76)', 'bme.begin()'))
    if (!r.ok) throw new Error(r.error.message)
    let lcd: LcdView | null = null
    const warnings: string[] = []
    const run = runProgram(r.program, { onPins: () => {}, onLcd: (_n, v) => (lcd = v), onWarning: (w) => warnings.push(w), i2c: (a) => a === 0x27 || a === 0x76 })
    vi.advanceTimersByTime(50)
    expect(lcd!.lines[0]).toBe('No sensor!      ')
    expect(warnings.join(' ')).toContain('bme.begin(0x76)')
    run.stop()
  })

  it('leaves the screen blank when the LCD is not wired', () => {
    const r = parseSketch(WEATHER)
    if (!r.ok) throw new Error(r.error.message)
    let lcd: LcdView | null = null
    const warnings: string[] = []
    const run = runProgram(r.program, { onPins: () => {}, onLcd: (_n, v) => (lcd = v), onWarning: (w) => warnings.push(w), i2c: (a) => a === 0x76 })
    vi.advanceTimersByTime(20)
    expect(lcd!.connected).toBe(false)
    expect(warnings.join(' ')).toContain('0x27')
    run.stop()
  })

  it('explains library mistakes', () => {
    expect(errorOf('LiquidCrystal_I2C lcd; void setup(){} void loop(){}').message).toContain('lcd(0x27, 16, 2)')
    expect(errorOf('LiquidCrystal_I2C lcd(0x27,16,2); void setup(){ lcd.SetCursor(0,0); } void loop(){}').message).toContain('lcd.setCursor')
    expect(errorOf('Adafruit_BME280 bme; void setup(){ int x = bme.readTemp(); } void loop(){}').message).toContain('readTemperature')
    expect(errorOf('LiquidCrystal_I2C lcd(0x27,16,2); void setup(){ int x = lcd.clear(); } void loop(){}').message).toContain("doesn't give back")
  })
})

describe('your own functions and interrupts', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('runs functions with inputs and return values', () => {
    const r = parseSketch(`
int doubled(int x) {
  return x * 2;
}
float half(float x) { return x / 2; }
void blinkTimes(int pin, int times) {
  for (int i = 0; i < times; i++) {
    digitalWrite(pin, HIGH);
    delay(100);
    digitalWrite(pin, LOW);
    delay(100);
  }
}
void setup() {
  Serial.begin(9600);
  pinMode(13, OUTPUT);
  Serial.println(doubled(21));
  Serial.println(half(5));
  int i = 7;
  blinkTimes(13, 2);
  Serial.println(i);
}
void loop() { delay(1000); }`)
    if (!r.ok) throw new Error(r.error.message)
    let out = ''
    const run = runProgram(r.program, { onPins: () => {}, onSerial: (t) => (out += t) })
    vi.advanceTimersByTime(500)
    expect(out).toBe('42\n2.50\n7\n')
    run.stop()
  })

  it('fires an interrupt even during a long delay', () => {
    const r = parseSketch(`
volatile int presses = 0;
void onPress() {
  presses++;
}
void setup() {
  pinMode(2, INPUT_PULLUP);
  attachInterrupt(digitalPinToInterrupt(2), onPress, FALLING);
  Serial.begin(9600);
}
void loop() {
  delay(5000);
  Serial.println(presses);
}`)
    if (!r.ok) throw new Error(r.error.message)
    let out = ''
    let down = false
    const run = runProgram(r.program, { onPins: () => {}, onSerial: (t) => (out += t), readInput: (p) => (p === 2 && down ? 0 : null) })
    for (let i = 0; i < 3; i++) {
      vi.advanceTimersByTime(200)
      down = true
      vi.advanceTimersByTime(200)
      down = false
    }
    vi.advanceTimersByTime(5000)
    expect(out.split('\n')[0]).toBe('3')
    run.stop()
  })

  it('explains function and interrupt mistakes', () => {
    expect(errorOf('void f() { return 5; } void setup(){} void loop(){}').message).toContain('void')
    expect(errorOf('int f(int a) { return a; } void setup(){ int x = f(); } void loop(){}').message).toContain('takes 1 value')
    expect(errorOf('void f() {} void setup(){ attachInterrupt(0, f, SIDEWAYS); } void loop(){}').message).toContain('FALLING')
    expect(errorOf('void setup(){ attachInterrupt(0, nothing, FALLING); } void loop(){}').message).toContain('name of your function')
  })
})

describe('arrays, bit maths and shiftOut', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  const runIt = (src: string, ms = 50) => {
    const r = parseSketch(src)
    if (!r.ok) throw new Error(r.error.message)
    let pins: Record<number, PinState> = {}
    let out = ''
    let error: string | null = null
    const run = runProgram(r.program, { onPins: (p) => (pins = p), onSerial: (t) => (out += t), onError: (e) => (error = e.message) })
    vi.advanceTimersByTime(ms)
    run.stop()
    return { pins, out, error }
  }

  it('reads and writes arrays and does bit maths', () => {
    const { out, error } = runIt(`int seg[4] = {0b0011, B0101, 7, 8};
int sum = 0;
void setup() {
  Serial.begin(9600);
  seg[2] += 10;
  for (int i = 0; i < 4; i++) sum += seg[i];
  Serial.println(sum);
  Serial.println(seg[0] & seg[1]);
  Serial.println(seg[0] | seg[1]);
  Serial.println(seg[0] ^ seg[1]);
  Serial.println(1 << 3);
  Serial.println(bitRead(5, 2));
  int x = 0xFF;
  x >>= 4;
  x &= ~1;
  Serial.println(x);
  int buf[3];
  buf[1]++;
  Serial.println(buf[1] + buf[0]);
}
void loop() { delay(100); }`)
    expect(error).toBeNull()
    expect(out.trim().split('\n')).toEqual(['33', '1', '7', '6', '8', '1', '14', '1'])
  })

  it('stops with a clear error past the end of a list', () => {
    const { error } = runIt(`int a[3] = {1, 2, 3};
void setup() { Serial.begin(9600); Serial.println(a[3]); }
void loop() {}`)
    expect(error).toContain('a[3] is outside the list')
  })

  it('latches a shifted byte into the 74HC595 when the latch pin rises', () => {
    const src = (order: string) => `const int dataPin = 11;
const int clockPin = 12;
const int latchPin = 8;
void setup() {
  pinMode(dataPin, OUTPUT);
  pinMode(clockPin, OUTPUT);
  pinMode(latchPin, OUTPUT);
  digitalWrite(latchPin, LOW);
  shiftOut(dataPin, clockPin, ${order}, 0b00000110);
  digitalWrite(latchPin, HIGH);
}
void loop() { delay(100); }`
    expect(runIt(src('MSBFIRST')).pins[11].shift).toBe(6)
    expect(runIt(src('LSBFIRST')).pins[11].shift).toBe(0b01100000)
  })
})
