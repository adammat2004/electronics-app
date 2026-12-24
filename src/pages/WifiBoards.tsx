import { useState } from 'react'
import { Link } from 'react-router-dom'
import Lesson from '../components/Lesson'
import { Activity, Metrics, Pick, Prose, Sort, TryIt } from '../components/LessonKit'
import { ohmsOptions } from '../content/format'
import { sorted, type SortCase } from '../content/sort'
import type { Question } from '../components/Quiz'

const ID = 'wifi-boards'

const QUIZ: Question[] = [
  { text: 'You want a battery sensor that posts readings over Wi-Fi. Which board fits best?', opts: ['An ESP32 or Pico W', 'An Arduino Uno', 'A Raspberry Pi 4'], right: 0, why: 'Microcontrollers with Wi-Fi use little power and start instantly. A Pi 4 is a whole computer and drains a battery fast.' },
  { text: 'An ESP32’s pins run at 3.3 V. What happens if you feed 5 V into one?', opts: ['You can damage it', 'It reads extra HIGH', 'Nothing'], right: 0, why: 'ESP32 and Pico pins aren’t 5 V tolerant. Use a voltage divider or a level shifter for 5 V signals.' },
  { text: 'How does your phone find the board’s web page?', opts: ['By its IP address on your network, like 192.168.1.42', 'Through Bluetooth', 'By its USB port'], right: 0, why: 'The router gives the board an IP address when it joins. The board prints it to Serial so you know where to look.' },
  { text: 'Is it OK to share your sketch online with your Wi-Fi password in it?', opts: ['No: keep passwords in a separate file you don’t share', 'Yes, it’s only a sketch', 'Only on weekends'], right: 0, why: 'Anyone who reads it could join your network. Put secrets in a separate secrets.h file and leave it out when sharing.' },
]

const STEPS = [
  { title: 'Join the network', text: 'At power-up, the board connects to your router using the network name (SSID) and password in your code.', active: ['board', 'router'] },
  { title: 'Get an address', text: 'The router hands out an IP address, like 192.168.1.42. The sketch prints it to the serial monitor so you know where to find the board.', active: ['router', 'board'] },
  { title: 'Ask for the page', text: 'You type http://192.168.1.42 into your phone’s browser. The request travels to the router and on to the board.', active: ['phone', 'router', 'board'] },
  { title: 'Build the reply', text: 'Code on the board runs, just like home() in the Pi dashboard. It reads the sensor and builds the page as text.', active: ['board', 'sensor'] },
  { title: 'Show it', text: 'The page travels back through the router and your phone draws it. Every refresh repeats steps 3 to 5.', active: ['board', 'router', 'phone'] },
]

// The order the choices are listed in: a fixed shuffle of STEPS.
const CHOICES = [3, 0, 4, 2, 1]

/** Rebuild a page request one step at a time, choosing what happens next. */
function Journey() {
  const [placed, setPlaced] = useState(0)
  const [wrong, setWrong] = useState<number | null>(null)
  const step = STEPS[Math.max(0, placed - 1)]
  const on = (k: string) => placed > 0 && step.active.includes(k)
  const box = (k: string, x: number, label: string, sub: string, color: string) => (
    <g>
      <rect x={x - 70} y="50" width="140" height="80" rx="12" fill={on(k) ? color : '#E4E7EB'} stroke={on(k) ? '#0F172A' : 'none'} strokeWidth="2" />
      <text x={x} y="86" textAnchor="middle" fontSize="15" fontWeight="700" fill={on(k) ? '#fff' : '#7A8592'}>{label}</text>
      <text x={x} y="108" textAnchor="middle" fontSize="12" fill={on(k) ? '#F0F4F8' : '#9AA3AD'}>{sub}</text>
    </g>
  )
  const link = (a: number, b: number, k1: string, k2: string) => (
    <line x1={a + 72} y1="90" x2={b - 72} y2="90" stroke={on(k1) && on(k2) ? '#F5A524' : '#C9CED5'} strokeWidth="4" strokeDasharray="8 6" />
  )
  return <TryIt lesson={ID} title="How your phone reaches the board" goals={[['Put the five steps in order, from switching the board on to seeing the page.', placed === STEPS.length]]}>
    <svg viewBox="0 0 640 190" role="img" aria-label={placed ? `Step ${placed}: ${step.title}. ${step.text}` : 'A phone, a Wi-Fi router and an ESP32 with a sensor.'} style={{ width: '100%', height: 'auto', background: 'var(--bg)', borderRadius: 5 }}>
      {link(100, 320, 'phone', 'router')}
      {link(320, 540, 'router', 'board')}
      {box('phone', 100, 'Your phone', 'browser', '#2F6FD0')}
      {box('router', 320, 'Wi-Fi router', 'hands out addresses', '#5B6573')}
      {box('board', 540, 'ESP32', '192.168.1.42', '#0F7C8A')}
      <rect x="490" y="150" width="100" height="30" rx="6" fill={on('sensor') ? '#6E3FA8' : '#E4E7EB'} />
      <text x="540" y="170" textAnchor="middle" fontSize="12" fontWeight="700" fill={on('sensor') ? '#fff' : '#9AA3AD'}>BME280</text>
      <line x1="540" y1="130" x2="540" y2="150" stroke={on('sensor') ? '#6E3FA8' : '#C9CED5'} strokeWidth="3" />
    </svg>
    <ol className="stacked" style={{ margin: 0, paddingLeft: 22, gap: 8 }}>
      {STEPS.slice(0, placed).map(s => <li key={s.title}><strong>{s.title}.</strong> {s.text}</li>)}
    </ol>
    {placed < STEPS.length && <div className="stacked">
      <strong>{placed ? 'What happens next?' : 'The board has just been switched on. What happens first?'}</strong>
      <div className="choice-row">
        {CHOICES.filter(c => c >= placed).map(c => <button key={c} type="button" onClick={() => {
          if (c === placed) { setPlaced(placed + 1); setWrong(null) } else setWrong(c)
        }}>{STEPS[c].title}</button>)}
      </div>
    </div>}
    {wrong !== null && <p className="verdict bad" role="status">“{STEPS[wrong].title}” comes later. Something else has to happen before it can.</p>}
  </TryIt>
}

const OHMS = ohmsOptions([1000, 2200, 3300, 4700, 10000])

/** Bring a 5 V sensor signal down to something a 3.3 V pin can take. */
function LevelDivider() {
  const [r1, setR1] = useState(1000)
  const [r2, setR2] = useState(10000)
  const pin = (5 * r2) / (r1 + r2)
  const over = pin > 3.3
  return <TryIt lesson={ID} first={1} title="Protect a 3.3 V pin" goals={[['A distance sensor sends 5 V pulses. Choose two resistors that put between 2.8 and 3.3 V on the pin.', pin >= 2.8 && !over]]}>
    <div className="lab-controls">
      <Pick label="R1, from sensor to pin" value={r1} options={OHMS} onChange={setR1} />
      <Pick label="R2, from pin to GND" value={r2} options={OHMS} onChange={setR2} />
    </div>
    <Metrics items={[['Sensor output', '5.00 V'], ['On the ESP32 pin', `${pin.toFixed(2)} V`, over ? 'bad' : 'good'], ['Reads as', over ? 'Too high' : pin >= 2.5 ? 'HIGH' : 'Unreliable', over || pin < 2.5 ? 'bad' : 'good']]} />
    <p className={`verdict ${over ? 'bad' : ''}`} role="status">{over ? 'That’s over 3.3 V and could damage the chip. Give R2 a smaller share.' : pin < 2.5 ? 'Safe, but too low to count as a definite HIGH.' : 'High enough to read as HIGH.'} It’s the same <Link to="/theory/dividers">voltage divider</Link> as ever.</p>
  </TryIt>
}

const JOBS: SortCase[] = [
  ['A plant sensor on batteries that sends a reading to your phone each hour.', 'ESP32 or Pico W', 'Wi-Fi, and it can sleep between readings to save the battery.'],
  ['A first project: a traffic light with three LEDs.', 'Uno', 'No network needed. 5 V pins and simple tools make it a friendly start.'],
  ['A home server that stores a year of readings and runs a camera.', 'Raspberry Pi 4', 'Files, video and several programs at once need a full computer.'],
  ['A lamp you can switch from any phone in the house.', 'ESP32 or Pico W', 'It serves a small web page and switches one pin. A Pi 4 could, but it’s far more than you need.'],
]

const ESP32_CODE = `#include <WiFi.h>
#include <WebServer.h>
#include "secrets.h"          // defines WIFI_NAME and WIFI_PASSWORD

WebServer server(80);

void home() {
  server.send(200, "text/html", "<h1>Hello from the ESP32</h1>");
}

void setup() {
  Serial.begin(115200);
  WiFi.begin(WIFI_NAME, WIFI_PASSWORD);
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println(WiFi.localIP());   // where to point your browser
  server.on("/", home);
  server.begin();
}

void loop() {
  server.handleClient();
}`

export default function WifiBoards() {
  const [jobs, setJobs] = useState<Record<number, string>>({})
  return <Lesson id={ID} goals={3} quiz={QUIZ} lead="The Uno can’t talk to your network on its own. Boards like the ESP32 and the Raspberry Pi Pico W put Wi-Fi on a cheap microcontroller, so a sensor can send readings to your phone from anywhere in the house.">
    <Prose>
      <h2>Meet the boards</h2>
      <p>Two of these four boards are microcontrollers with Wi-Fi built in. Compare them with the ones you know.</p>
    </Prose>
    <div className="card" style={{ padding: 0, overflowX: 'auto' }} tabIndex={0} role="region" aria-label="Boards compared">
      <table className="compare">
        <thead>
          <tr><td></td><th scope="col">Arduino Uno</th><th scope="col">ESP32</th><th scope="col">Pico W</th><th scope="col">Raspberry Pi 4</th></tr>
        </thead>
        <tbody>
          <tr><th scope="row">What it is</th><td>Microcontroller</td><td>Microcontroller</td><td>Microcontroller</td><td>Full computer</td></tr>
          <tr><th scope="row">Wi-Fi</th><td>No</td><td>Yes, plus Bluetooth</td><td>Yes</td><td>Yes</td></tr>
          <tr><th scope="row">Pin voltage</th><td>5 V</td><td>3.3 V</td><td>3.3 V</td><td>3.3 V</td></tr>
          <tr><th scope="row">Programmed in</th><td>Arduino C++</td><td>Arduino C++ or MicroPython</td><td>MicroPython or C++</td><td>Python and anything else</td></tr>
          <tr><th scope="row">Good for</th><td>Learning, simple gadgets</td><td>Wi-Fi sensors and gadgets</td><td>Wi-Fi sensors, in Python</td><td>Dashboards, cameras, servers</td></tr>
        </tbody>
      </table>
    </div>
    <Activity title="How your phone reaches the board" goals={1}><Journey /></Activity>
    <Prose>
      <h2>What changes from an Uno</h2>
      <p>Everything you’ve learned carries over. digitalWrite, analogRead, I2C sensors and servo control all work on an ESP32 through the Arduino IDE (add the ESP32 boards in the Boards Manager). The Pico W runs MicroPython, which is very close to the Python you wrote for the Pi.</p>
      <p>Two things change. Pins run at <strong>3.3 V</strong>, so a 5 V sensor output needs a voltage divider first. And analog readings go from 0 to 4095 instead of 0 to 1023, because the converter has 12 bits instead of 10.</p>
    </Prose>
    <Activity title="Protect a 3.3 V pin" first={1} goals={1}><LevelDivider /></Activity>
    <TryIt lesson={ID} first={2} title="Choose a board" goals={[[`Match all ${JOBS.length} projects to the best board.`, sorted(JOBS, jobs)]]}>
      <Sort cases={JOBS} options={['Uno', 'ESP32 or Pico W', 'Raspberry Pi 4']} answers={jobs} onAnswer={setJobs} />
    </TryIt>
    <Prose>
      <h2>A web page from an ESP32</h2>
      <p>Join the network, print the address, answer requests for <code className="code-inline">/</code>. You can run a sketch like this one in the <Link to="/projects/wifi-lamp">Wi-Fi lamp</Link> project, which has a simulated ESP32 and browser.</p>
      <pre className="code-block" tabIndex={0}>{ESP32_CODE}</pre>
      <div className="tip">Keep your network name and password in a separate secrets.h file, and leave that file out when you share your code.</div>
    </Prose>
  </Lesson>
}
