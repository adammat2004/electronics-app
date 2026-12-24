import { useState } from 'react'
import { Link } from 'react-router-dom'
import Lesson from '../components/Lesson'
import { Prose, Sort, TryIt } from '../components/LessonKit'
import { sorted, type SortCase } from '../content/sort'
import type { Question } from '../components/Quiz'

const ID = 'arduino-vs-pi'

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

const JOBS: SortCase[] = [
  ['A bike light that flashes, running from a coin cell.', 'Arduino', 'One tiny job and very little power. Booting Linux for it would flatten the battery.'],
  ['A digital photo frame that downloads pictures over Wi-Fi.', 'Raspberry Pi', 'It needs a network, storage and a proper screen, which is a computer’s job.'],
  ['A balancing robot that must react every 5 ms without fail.', 'Arduino', 'Exact timing. On a Pi, Linux might pause your code at the wrong moment.'],
  ['A camera that spots birds and saves a photo of each one.', 'Raspberry Pi', 'Image processing needs memory and speed that an Uno doesn’t have.'],
  ['A greenhouse with ten analog sensors and motors, and a web page of graphs.', 'Both', 'The Arduino reads the sensors and drives the motors. The Pi stores the data and serves the page.'],
  ['A doorbell that plays a tune when you press a button.', 'Arduino', 'A button, a buzzer and tone(). It starts the moment it gets power.'],
]
const WIRES: SortCase[] = [
  ['An LED with a 330 Ω resistor, from a Pi GPIO pin to GND.', 'Fine', 'The resistor keeps the current to a few milliamps.'],
  ['An Arduino output pin straight to a Pi GPIO pin.', 'Don’t', 'The Arduino puts out 5 V, and Pi pins can only take 3.3 V. Use a voltage divider or the USB cable.'],
  ['The Arduino’s USB cable plugged into the Pi.', 'Fine', 'This is the easy way to link them. The cable carries power and data.'],
  ['A small motor straight across a Pi GPIO pin and GND.', 'Don’t', 'A pin can give only a few milliamps. Use a driver and a separate supply, just as on an Arduino.'],
  ['A potentiometer from 3.3 V to GND, with its middle leg on a Pi GPIO pin, to read its position.', 'Don’t', 'It won’t break anything, but it can’t work. The Pi has no analog inputs, so it only sees HIGH or LOW.'],
]

export default function ArduinoVsPi() {
  const [jobs, setJobs] = useState<Record<number, string>>({})
  const [wires, setWires] = useState<Record<number, string>>({})
  return <Lesson id={ID} goals={2} quiz={QUIZ} lead="Both have pins you can wire LEDs and buttons to, but they’re very different machines. Knowing which to reach for saves a lot of frustration.">
    <Prose>
      <h2>Arduino Uno: a microcontroller</h2>
      <p>One chip, one job. Your sketch is the only thing it runs, from the moment it gets power until you unplug it. That makes it simple, tough and very precise.</p>
      <h2>Raspberry Pi: a computer</h2>
      <p>A whole computer the size of a credit card. It runs Linux, connects to Wi-Fi, plays video and runs Python, and it still has 26 GPIO pins for electronics.</p>
    </Prose>
    <div className="card" style={{ padding: 0, overflowX: 'auto' }} tabIndex={0} role="region" aria-label="Arduino Uno and Raspberry Pi compared">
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
    </div>
    <TryIt lesson={ID} title="Which board would you use?" goals={[[`Choose the best board for all ${JOBS.length} projects.`, sorted(JOBS, jobs)]]}>
      <Sort cases={JOBS} options={['Arduino', 'Raspberry Pi', 'Both']} answers={jobs} onAnswer={setJobs} />
    </TryIt>
    <Prose>
      <h2>Better together</h2>
      <p>Lots of real projects use both. The Arduino does the fast, exact work with sensors and motors; the Pi does the thinking, logging and networking, and the two talk over a USB cable. You’ll run exactly that in <Link to="/pi/serial">Serial communication</Link>.</p>
      <div className="tip">Everything you’ve learned about circuits still applies on a Pi: Ohm’s law, resistors for LEDs, pull-ups for buttons. Only the code and the pin voltage change.</div>
    </Prose>
    <TryIt lesson={ID} first={1} title="Would you connect it?" goals={[[`Judge all ${WIRES.length} connections.`, sorted(WIRES, wires)]]}>
      <Sort cases={WIRES} options={['Fine', 'Don’t']} answers={wires} onAnswer={setWires} />
    </TryIt>
  </Lesson>
}
