import LevelEyebrow from '../components/LevelEyebrow'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import LessonEnd from '../components/LessonEnd'
import type { Question } from '../components/Quiz'
import RaspberryPi from '../components/hardware/RaspberryPi'
import { PI_HEADER, PITCH, piPhysical } from '../components/hardware/geometry'

const LESSON_ID = 'python-gpio'

const QUIZ: Question[] = [
  { text: 'In gpiozero, LED(17) means the LED is on...', opts: ['Header pin 17', 'GPIO17 (header pin 11)'], right: 1, why: 'gpiozero uses BCM GPIO numbers, not the position on the header.' },
  { text: 'How does Python know which lines are inside a while loop?', opts: ['Curly braces { }', 'Indentation', 'A semicolon'], right: 1, why: 'Python uses indentation: every line indented under the colon belongs to the loop.' },
  { text: 'sleep(0.5) in Python waits for...', opts: ['0.5 milliseconds', 'Half a second', '5 seconds'], right: 1, why: 'Python’s sleep counts in seconds, so 0.5 is half a second, the same as delay(500) on Arduino.' },
  { text: 'Which header pin should never be wired straight to a GPIO pin?', opts: ['GND', '5V', 'Another GPIO set as an input'], right: 1, why: 'GPIO pins are 3.3 V. Connecting 5 V can damage the Pi.' },
]

function describe(n: number) {
  const label = PI_HEADER[n - 1]
  if (label === 'GND') return { title: `Pin ${n}: Ground (GND)`, body: 'Zero volts. Every circuit needs a path back here. All the GND pins are joined together.' }
  if (label === '5V') return { title: `Pin ${n}: 5 V power`, body: 'Comes straight from the power supply. Handy for powering 5 V parts, but never connect it to a GPIO pin.' }
  if (label === '3V3') return { title: `Pin ${n}: 3.3 V power`, body: 'A steady 3.3 V for sensors and pull-up resistors. It can only supply a small current.' }
  const bcm = Number(label.replace('GPIO', ''))
  const extra: Record<number, string> = {
    2: 'Also I2C data (SDA). It has a built-in 1.8 kΩ pull-up, so it reads HIGH when nothing is connected, which makes it a good button pin.',
    3: 'Also I2C clock (SCL), with a built-in pull-up.',
    14: 'Also the serial transmit line (TXD).',
    15: 'Also the serial receive line (RXD).',
    18: 'Can do hardware PWM, for smooth dimming and servos.',
    12: 'Can do hardware PWM.',
    13: 'Can do hardware PWM.',
    19: 'Can do hardware PWM.',
    10: 'Also SPI data out (MOSI).',
    9: 'Also SPI data in (MISO).',
    11: 'Also SPI clock (SCLK).',
    0: 'Reserved for HAT add-on boards to identify themselves. Best left alone.',
    1: 'Reserved for HAT add-on boards to identify themselves. Best left alone.',
  }
  return { title: `Pin ${n}: GPIO${bcm}`, body: `A general-purpose 3.3 V input or output. In Python you call it ${bcm}, e.g. LED(${bcm}). ${extra[bcm] ?? ''}` }
}

const ARDUINO = `void setup() {
  pinMode(13, OUTPUT);
}

void loop() {
  digitalWrite(13, HIGH);
  delay(1000);
  digitalWrite(13, LOW);
  delay(1000);
}`
const GPIOZERO = `from gpiozero import LED
from time import sleep

led = LED(17)

while True:
    led.on()
    sleep(1)
    led.off()
    sleep(1)`
const RPIGPIO = `import RPi.GPIO as GPIO
import time

GPIO.setmode(GPIO.BCM)
GPIO.setup(17, GPIO.OUT)

while True:
    GPIO.output(17, GPIO.HIGH)
    time.sleep(1)
    GPIO.output(17, GPIO.LOW)
    time.sleep(1)`

export default function PythonGpio() {
  const [pin, setPin] = useState(11)
  const info = describe(pin)
  const p1 = piPhysical(1)
  // Crop the board to the header area.
  const vb = { x: p1.x - 40, y: -40, w: 20 * PITCH + 80, h: 110 }

  return (
    <div className="page narrow">
      <div className="stack" style={{ gap: 10 }}>
        <LevelEyebrow concept={LESSON_ID} />
        <h1>Python and GPIO</h1>
        <p className="lead">The Pi’s 40-pin header is its link to the outside world. Python, with the gpiozero library, makes those pins as easy to use as an Arduino’s.</p>
      </div>

      <p className="tip">New to Python? Start with <Link to="/theory/python-basics">Python basics</Link> and come back when you’ve written a few lines.</p>

      <section className="card stack" style={{ gap: 14 }}>
        <h2 style={{ fontSize: 22 }}>Explore the header</h2>
        <p className="muted" style={{ fontSize: 15 }}>Click any pin. Pin 1 is the one in the square outline. Odd numbers run along the inner row, even numbers along the edge.</p>
        <svg viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`} role="group" aria-label="Raspberry Pi GPIO header" style={{ width: '100%', height: 'auto', background: '#EDEBE4', borderRadius: 10 }}>
          <RaspberryPi x={0} y={0} />
          {PI_HEADER.map((label, i) => {
            const n = i + 1
            const p = piPhysical(n)
            const on = n === pin
            return (
              <g key={n} role="button" tabIndex={0} aria-label={`Pin ${n}: ${label}`} aria-pressed={on} className="bb-hole" style={{ cursor: 'pointer', outline: 'none' }} onClick={() => setPin(n)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    setPin(n)
                  }
                }}>
                <rect x={p.x - PITCH / 2} y={p.y - PITCH / 2} width={PITCH} height={PITCH} fill="transparent" />
                <rect x={p.x - 5.5} y={p.y - 5.5} width="11" height="11" rx="2" fill={on ? '#F5A524' : 'transparent'} opacity="0.7" />
              </g>
            )
          })}
        </svg>
        <div aria-live="polite" style={{ background: 'var(--bg)', borderRadius: 12, padding: '14px 18px' }}>
          <h3 style={{ fontSize: 18, marginBottom: 6 }}>{info.title}</h3>
          <p style={{ fontSize: 15.5, lineHeight: 1.55 }}>{info.body}</p>
        </div>
      </section>

      <section className="stack" style={{ fontSize: 17, lineHeight: 1.65 }}>
        <h2 style={{ fontSize: 24 }}>Two ways to number pins</h2>
        <p>Every GPIO pin has two numbers: its <strong>position</strong> on the header (1–40, called BOARD numbering) and its <strong>GPIO number</strong> inside the chip (called BCM numbering). gpiozero always uses GPIO numbers, so <code>LED(17)</code> means GPIO17, which is header pin 11. Getting these mixed up is the most common Pi wiring mistake.</p>
      </section>

      <section className="stack" style={{ gap: 14 }}>
        <h2 style={{ fontSize: 24 }}>The same blink, three ways</h2>
        <div className="row" style={{ gap: 14 }}>
          <div className="stack" style={{ flex: '1 1 240px', gap: 6 }}>
            <h3 style={{ fontSize: 16 }}>Arduino C++</h3>
            <pre className="code-snippet">{ARDUINO}</pre>
          </div>
          <div className="stack" style={{ flex: '1 1 240px', gap: 6 }}>
            <h3 style={{ fontSize: 16 }}>Python, gpiozero</h3>
            <pre className="code-snippet">{GPIOZERO}</pre>
          </div>
          <div className="stack" style={{ flex: '1 1 240px', gap: 6 }}>
            <h3 style={{ fontSize: 16 }}>Python, RPi.GPIO</h3>
            <pre className="code-snippet">{RPIGPIO}</pre>
          </div>
        </div>
        <ul style={{ margin: 0, paddingLeft: 22, fontSize: 16.5, lineHeight: 1.7 }}>
          <li><strong>No setup() and loop().</strong> A Python script runs from top to bottom once. <code>while True:</code> makes the forever-loop yourself.</li>
          <li><strong>Indentation matters.</strong> Python has no braces: the indented lines under a colon are the block. Use 4 spaces.</li>
          <li><strong>No semicolons or types.</strong> Just write <code>led = LED(17)</code>.</li>
          <li><strong>Seconds, not milliseconds.</strong> <code>sleep(0.25)</code> is a quarter of a second.</li>
          <li><strong>gpiozero or RPi.GPIO?</strong> Start with gpiozero: it’s shorter and harder to get wrong. RPi.GPIO is older and lower-level, and you’ll see it in lots of tutorials.</li>
        </ul>
        <p style={{ fontSize: 17 }}>Try it in <Link to="/projects/pi-blink">Blink and button in Python</Link>.</p>
      </section>

      <LessonEnd lessonId={LESSON_ID} questions={QUIZ} />
    </div>
  )
}
