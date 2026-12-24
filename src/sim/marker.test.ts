import { describe, expect, it } from 'vitest'
import { PROJECTS } from '../content/projects'
import { TASKS } from '../content/tasks'
import { mark, record, type HardwareTest } from './marker'

const project = (id: string) => PROJECTS.find(p => p.id === id)!
/** Mark an answer to a step, found by its title. */
function answer(id: string, title: string, code: string) {
  const i = project(id).steps.findIndex(s => s.title.includes(title))
  const { task } = TASKS[id][i]
  if (task.kind !== 'code') throw new Error(`${id}: ${title} isn't a coding step`)
  return mark(project(id), code, task.tests)
}

/** Answers that work, but look nothing like the model solution. */
const OTHER_WAYS: [id: string, title: string, how: string, code: string][] = [
  ['blink-led', 'heartbeat', 'millis and the remainder operator', `
void setup() { pinMode(LED_BUILTIN, OUTPUT); }
void loop() {
  unsigned long t = millis() % 1000;
  digitalWrite(LED_BUILTIN, t < 100 || (t >= 200 && t < 300) ? HIGH : LOW);
}`],
  ['blink-led', 'speed up', 'a while loop', `
void setup() { pinMode(13, OUTPUT); }
void loop() {
  int pause = 500;
  while (pause >= 100) {
    digitalWrite(13, 1); delay(pause);
    digitalWrite(13, 0); delay(pause);
    pause -= 100;
  }
}`],
  ['blink-led', 'lighthouse', 'an array of times', `
#define LED 13
int times[] = {1500, 300, 300, 300, 300, 2000};
void setup() { pinMode(LED, OUTPUT); }
void loop() {
  for (int i = 0; i < 6; ++i) {
    digitalWrite(LED, i % 2 == 0);
    delay(times[i]);
  }
}`],
  ['button-led', 'press on, press off', 'waiting for the button to be released', `
bool on = false;
void setup() { pinMode(2, INPUT_PULLUP); pinMode(13, OUTPUT); }
void loop() {
  if (!digitalRead(2)) {
    on = !on;
    digitalWrite(13, on);
    delay(30);
    while (!digitalRead(2)) { }
    delay(30);
  }
}`],
  ['button-led', 'press counter', 'an interrupt', `
volatile int presses = 0;
int shown = 0;
void pressed() { presses++; }
void setup() {
  pinMode(2, INPUT_PULLUP);
  pinMode(13, OUTPUT);
  Serial.begin(115200);
  attachInterrupt(digitalPinToInterrupt(2), pressed, FALLING);
}
void loop() {
  digitalWrite(13, digitalRead(2) == HIGH ? LOW : HIGH);
  if (shown != presses) {
    shown = presses;
    Serial.println("Presses: " + String(shown));
  }
}`],
  ['fader', 'four-level lamp', 'written out line by line', `
void setup() { pinMode(9, OUTPUT); }
void loop() {
  digitalWrite(9, LOW); delay(500);
  analogWrite(9, 64); delay(500);
  analogWrite(9, 128); delay(500);
  digitalWrite(9, HIGH); delay(500);
}`],
  ['traffic-light', 'race start', 'a state number and switch', `
int stage = 0;
void setup() { for (int p = 10; p <= 12; p++) pinMode(p, OUTPUT); }
void loop() {
  switch (stage) {
    case 0: digitalWrite(12, HIGH); digitalWrite(11, HIGH); digitalWrite(10, HIGH); delay(1000); break;
    case 1: digitalWrite(12, LOW); delay(1000); break;
    default: digitalWrite(11, LOW); delay(3000);
  }
  stage = (stage + 1) % 3;
}`],
  ['dimmer', 'blink-rate dial', 'its own sum in place of map()', `
void setup() { pinMode(9, OUTPUT); }
void loop() {
  int ms = 100 + analogRead(A0) * 900L / 1023;
  analogWrite(9, 255); delay(ms);
  analogWrite(9, 0); delay(ms);
}`],
  ['night-light', 'light meter', 'millis() in place of delay()', `
unsigned long last = 0;
void setup() { pinMode(9, OUTPUT); Serial.begin(9600); }
void loop() {
  if (millis() - last < 500) return;
  last = millis();
  const int v = analogRead(A0);
  int level = v < 300 ? 255 : v > 700 ? 0 : 60;
  analogWrite(9, level);
  Serial.println(level == 255 ? "Dark" : level == 60 ? "Dim" : "Bright");
}`],
  ['thermometer', 'frost alarm', 'millivolts', `
void setup() { Serial.begin(9600); pinMode(13, OUTPUT); }
void loop() {
  float mv = analogRead(A0) * (5000.0 / 1023);
  float c = (mv - 500) / 10;
  bool frost = c < 3.0;
  digitalWrite(13, frost);
  Serial.print("Temp: "); Serial.print(c, 1); Serial.println(" C");
  if (frost) Serial.println("Frost!");
  delay(1000);
}`],
  ['shift-register', 'launch counter', 'counting with n--, and one loop for the flashes', `
void show(int v) {
  digitalWrite(8, LOW);
  shiftOut(11, 12, MSBFIRST, v);
  digitalWrite(8, HIGH);
}
void setup() { pinMode(8, OUTPUT); pinMode(11, OUTPUT); pinMode(12, OUTPUT); }
void loop() {
  int n = 10;
  while (n >= 0) { show(n--); delay(1000); }
  for (int i = 0; i < 6; i++) { show(i % 2 ? 0 : 0xFF); delay(250); }
}`],
  ['reaction-timer', 'stopwatch', 'waiting for each press in turn', `
void press() {
  while (digitalRead(2) == HIGH) delay(1);
  delay(20);
}
void release() {
  while (digitalRead(2) == LOW) delay(1);
  delay(20);
}
void setup() { pinMode(2, INPUT_PULLUP); pinMode(13, OUTPUT); Serial.begin(9600); }
void loop() {
  press();
  unsigned long start = millis();
  digitalWrite(13, HIGH);
  release();
  press();
  float s = (millis() - start) / 1000.0;
  digitalWrite(13, LOW);
  Serial.print("Time: "); Serial.print(s); Serial.println(" s");
  release();
}`],
  ['pi-blink', 'press on, press off', 'polling', `
import time
from gpiozero import LED, Button
led = LED(17)
button = Button(2)
before = False
while True:
    now = button.is_pressed
    if now and not before:
        led.toggle()
    before = now
    time.sleep(0.02)
`],
  ['pi-blink', 'photo timer', 'led.blink() and a callback', `
from gpiozero import LED, Button
from signal import pause
led = LED(17)
button = Button(2)
def shoot():
    led.blink(on_time=0.3, off_time=0.3, n=5, background=False)
    print("Click!")
button.when_pressed = shoot
pause()
`],
  ['pi-reaction', 'button masher', 'polling until the time is up', `
from gpiozero import LED, Button
from time import time, sleep
led, button = LED(17), Button(2)
led.on()
end = time() + 5
presses = 0
was = False
while time() < end:
    if button.is_pressed and not was:
        presses += 1
    was = button.is_pressed
    sleep(0.01)
led.off()
print("Presses:", presses)
`],
  ['pi-dashboard', 'damp checker', 'one function for the reading, and a one-line answer', `
from flask import Flask
import board
from adafruit_bme280 import basic as adafruit_bme280
sensor = adafruit_bme280.Adafruit_BME280_I2C(board.I2C(), address=0x76)
app = Flask(__name__)
def humidity():
    return round(sensor.relative_humidity)
@app.route("/")
def index():
    return "Humidity: " + str(humidity()) + "%"
@app.route("/advice")
def tips():
    return "Open a window" if humidity() > 60 else "All good"
if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000)
`],
]

describe('an answer passes however it is written', () => {
  it.each(OTHER_WAYS)('%s, %s: %s', async (id, title, _how, code) => {
    expect(await answer(id, title, code)).toMatchObject({ ok: true, message: '' })
  })
})

describe('answers that look right but don’t work', () => {
  it('fails a sketch that only mentions the right things', async () => {
    const r = await answer('blink-led', 'lighthouse', `
// digitalWrite(13, HIGH); delay(1500); delay(300); delay(300);
void setup() { pinMode(13, OUTPUT); }
void loop() { digitalWrite(13, HIGH); delay(1500); digitalWrite(13, LOW); delay(300); }`)
    expect(r.ok).toBe(false)
    expect(r.checks.map(c => c.state)).toEqual(['pass', 'fail', 'skipped'])
  })
  it('counts a held button as many presses if the code does', async () => {
    const r = await answer('button-led', 'press counter', `
int n = 0;
void setup() { pinMode(2, INPUT_PULLUP); pinMode(13, OUTPUT); Serial.begin(9600); }
void loop() {
  digitalWrite(13, !digitalRead(2));
  if (digitalRead(2) == LOW) { n++; Serial.print("Presses: "); Serial.println(n); delay(50); }
}`)
    expect(r).toMatchObject({ ok: false, show: 'serial' })
    expect(r.got).toMatch(/Presses: \d/)
  })
})

describe('programs that break', () => {
  const never: HardwareTest[] = [{ name: 'Anything', ms: 1000, pass: () => true, say: '' }]
  it('reports a line that can’t be read', async () => {
    const r = await mark(project('blink-led'), 'void setup() {}\nvoid loop() {\n  digitalWrite(13, HIGH)\n}', never)
    expect(r.ok).toBe(false)
    expect(r.message).toMatch(/line \d/i)
  })
  it('reports a mistake found while it runs', async () => {
    const r = await mark(project('pi-blink'), 'x = 1\nprint(y)\n', never)
    expect(r).toMatchObject({ ok: false, checks: [{ state: 'fail' }] })
    expect(r.message).toContain('Line 2')
  })
  it('gives up on a loop with no delay instead of freezing the page', async () => {
    const started = Date.now()
    const r = await record(project('pi-blink'), 'while True:\n    pass\n', { ms: 60_000 })
    expect(r.pages).toEqual([])
    expect(Date.now() - started).toBeLessThan(6000)
  }, 10_000)
})

it('presses the button after the LED, moves sliders and opens pages', async () => {
  const r = await record(project('reaction-timer'), project('reaction-timer').sketch, { ms: 12_000, react: { pin: 13, after: [300] } })
  expect(r.serial).toMatch(/Reaction time: 3\d\d ms/)
  const dim = await record(project('dimmer'), project('dimmer').sketch, { ms: 1000, look: { pot: 0 }, change: [{ at: 500, pot: 1 }] })
  expect([dim.level(9, 400), dim.level(9, 900)]).toEqual([0, 255])
  const web = await record(project('pi-dashboard'), project('pi-dashboard').sketch, { ms: 3000, visit: [{ at: 1000, path: '/' }, { at: 2000, path: '/nowhere' }] })
  expect(web.pages.map(p => p.status)).toEqual([200, 404])
})
