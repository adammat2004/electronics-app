import LevelEyebrow from '../components/LevelEyebrow'
import { Link } from 'react-router-dom'
import LessonEnd from '../components/LessonEnd'
import type { Question } from '../components/Quiz'

const LESSON_ID = 'arduino-vs-pi'

const QUIZ: Question[] = [
  { text: 'You want a plant-watering timer that runs for months on batteries. Which board?', opts: ['Arduino', 'Raspberry Pi'], right: 0, why: 'An Arduino starts instantly, uses a tiny amount of power and has nothing to crash or corrupt.' },
  { text: 'You want a doorbell camera that streams video to your phone. Which board?', opts: ['Arduino', 'Raspberry Pi'], right: 1, why: 'Video and Wi-Fi need a real computer with an operating system, lots of memory and a camera port.' },
  { text: 'What voltage do the Pi’s GPIO pins use?', opts: ['3.3 V', '5 V', '12 V'], right: 0, why: 'Pi pins are 3.3 V. Putting 5 V on one can damage the Pi.' },
  { text: 'You need to read six analog sensors. What’s the simplest setup?', opts: ['Pi on its own', 'Arduino, or a Pi with an Arduino or ADC chip'], right: 1, why: 'The Pi has no analog inputs. An Arduino has six built in; a Pi needs extra hardware.' },
]

const ROWS: [string, string, string][] = [
  ['What it is', 'A microcontroller: one small chip that runs one program', 'A full computer running Linux, with a desktop if you want one'],
  ['Language', 'Arduino C++ (sketches)', 'Python is the usual choice, but anything Linux runs'],
  ['Starts in', 'Under a second, straight into your code', 'About 20–30 seconds to boot'],
  ['Pin voltage', '5 V', '3.3 V (never connect 5 V to a GPIO pin)'],
  ['Analog inputs', 'Six (A0–A5)', 'None: needs an ADC chip or an Arduino'],
  ['Timing', 'Exact: nothing else is running', 'Close, but Linux can pause your code for a moment'],
  ['Power', 'Usually lower power. Battery life depends on the circuit.', 'Use the supply recommended for your Pi model.'],
  ['Good at', 'Reading sensors, driving motors and LEDs, real-time control', 'Networking, cameras, screens, files, heavy maths, running several programs'],
]

export default function ArduinoVsPi() {
  return (
    <div className="page narrow">
      <div className="stack" style={{ gap: 10 }}>
        <LevelEyebrow concept={LESSON_ID} />
        <h1>Arduino vs Raspberry Pi</h1>
        <p className="lead">Both have pins you can wire LEDs and buttons to, but they’re very different machines. Knowing which to reach for saves a lot of frustration.</p>
      </div>

      <section className="row" style={{ gap: 20 }}>
        <div className="card stack" style={{ flex: '1 1 300px', gap: 10 }}>
          <span className="pill teal" style={{ alignSelf: 'flex-start' }}>Microcontroller</span>
          <h2 style={{ fontSize: 22 }}>Arduino Uno</h2>
          <p style={{ lineHeight: 1.6 }}>One chip, one job. Your sketch is the only thing it runs, from the moment it gets power until you unplug it. That makes it simple, tough and very precise.</p>
        </div>
        <div className="card stack" style={{ flex: '1 1 300px', gap: 10 }}>
          <span className="pill amber" style={{ alignSelf: 'flex-start' }}>Single-board computer</span>
          <h2 style={{ fontSize: 22 }}>Raspberry Pi</h2>
          <p style={{ lineHeight: 1.6 }}>A whole computer the size of a credit card. It runs Linux, connects to Wi-Fi, plays video and runs Python, and it still has 26 GPIO pins for electronics.</p>
        </div>
      </section>

      <section className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <table className="compare">
          <thead>
            <tr><th scope="col"><span className="sr-only">Feature</span></th><th scope="col">Arduino Uno</th><th scope="col">Raspberry Pi 4</th></tr>
          </thead>
          <tbody>
            {ROWS.map(([k, a, b]) => (
              <tr key={k}><th scope="row">{k}</th><td>{a}</td><td>{b}</td></tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="stack" style={{ fontSize: 17, lineHeight: 1.65 }}>
        <h2 style={{ fontSize: 24 }}>Better together</h2>
        <p>Lots of real projects use both. The Arduino does the fast, exact work with sensors and motors; the Pi does the thinking, logging and networking, and the two talk over a USB cable. You’ll build exactly that in <Link to="/pi/serial">Pi talks to Arduino over serial</Link>.</p>
        <div className="tip">Everything in Levels 1–3 still applies on a Pi: Ohm’s law, resistors for LEDs, pull-ups for buttons. Only the code and the pin voltage change.</div>
      </section>

      <LessonEnd lessonId={LESSON_ID} questions={QUIZ} />
    </div>
  )
}
