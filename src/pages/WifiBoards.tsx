import LevelEyebrow from '../components/LevelEyebrow'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import LessonEnd from '../components/LessonEnd'
import type { Question } from '../components/Quiz'

const LESSON_ID = 'wifi-boards'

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

function Journey() {
  const [i, setI] = useState(0)
  const step = STEPS[i]
  const on = (k: string) => step.active.includes(k)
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
  return (
    <section className="card stack" style={{ gap: 14 }}>
      <h2 style={{ fontSize: 22 }}>How your phone reaches the board</h2>
      <svg viewBox="0 0 640 190" role="img" aria-label={`Step ${i + 1}: ${step.title}. ${step.text}`} style={{ width: '100%', height: 'auto', background: 'var(--bg)', borderRadius: 12 }}>
        {link(100, 320, 'phone', 'router')}
        {link(320, 540, 'router', 'board')}
        {box('phone', 100, 'Your phone', 'browser', '#2F6FD0')}
        {box('router', 320, 'Wi-Fi router', 'hands out addresses', '#5B6573')}
        {box('board', 540, 'ESP32', '192.168.1.42', '#0F7C8A')}
        <rect x="490" y="150" width="100" height="30" rx="6" fill={on('sensor') ? '#6E3FA8' : '#E4E7EB'} />
        <text x="540" y="170" textAnchor="middle" fontSize="12" fontWeight="700" fill={on('sensor') ? '#fff' : '#9AA3AD'}>BME280</text>
        <line x1="540" y1="130" x2="540" y2="150" stroke={on('sensor') ? '#6E3FA8' : '#C9CED5'} strokeWidth="3" />
      </svg>
      <div className="tip" aria-live="polite"><strong>{i + 1}. {step.title}.</strong> {step.text}</div>
      <div style={{ display: 'flex', gap: 10 }}>
        <button type="button" className="btn btn-ghost" onClick={() => setI(Math.max(0, i - 1))} disabled={i === 0}>Back</button>
        <button type="button" className="btn btn-primary" onClick={() => setI((i + 1) % STEPS.length)}>{i === STEPS.length - 1 ? 'Start again' : 'Next step'}</button>
      </div>
    </section>
  )
}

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
  return (
    <div className="page narrow">
      <div className="stack" style={{ gap: 10 }}>
        <LevelEyebrow concept={LESSON_ID} />
        <h1>Wi-Fi boards: ESP32 and Pico W</h1>
        <p className="lead">The Uno can’t talk to your network on its own. Boards like the ESP32 and the Raspberry Pi Pico W put Wi-Fi on a cheap microcontroller, so a sensor can send readings to your phone from anywhere in the house.</p>
      </div>

      <section className="card" style={{ padding: 0, overflowX: 'auto' }}>
        <table className="compare">
          <thead>
            <tr><th scope="col"></th><th scope="col">Arduino Uno</th><th scope="col">ESP32</th><th scope="col">Pico W</th><th scope="col">Raspberry Pi 4</th></tr>
          </thead>
          <tbody>
            <tr><th scope="row">What it is</th><td>Microcontroller</td><td>Microcontroller</td><td>Microcontroller</td><td>Full computer</td></tr>
            <tr><th scope="row">Wi-Fi</th><td>No</td><td>Yes, plus Bluetooth</td><td>Yes</td><td>Yes</td></tr>
            <tr><th scope="row">Pin voltage</th><td>5 V</td><td>3.3 V</td><td>3.3 V</td><td>3.3 V</td></tr>
            <tr><th scope="row">Programmed in</th><td>Arduino C++</td><td>Arduino C++ or MicroPython</td><td>MicroPython or C++</td><td>Python and anything else</td></tr>
            <tr><th scope="row">Good for</th><td>Learning, simple gadgets</td><td>Wi-Fi sensors and gadgets</td><td>Wi-Fi sensors, in Python</td><td>Dashboards, cameras, servers</td></tr>
          </tbody>
        </table>
      </section>

      <section className="stack" style={{ fontSize: 17, lineHeight: 1.65 }}>
        <p>Everything you’ve learned carries over. digitalWrite, analogRead, I2C sensors and the Servo library all work on an ESP32 through the Arduino IDE (add the ESP32 boards in the Boards Manager). The Pico W runs MicroPython, which is very close to the Python you wrote for the Pi.</p>
        <p>Two things change. Pins run at <strong>3.3 V</strong>, so a 5 V sensor output needs a voltage divider first. And analog readings go from 0 to 4095 instead of 0 to 1023, because the converter has 12 bits instead of 10.</p>
      </section>

      <Journey />

      <section className="stack" style={{ fontSize: 17, lineHeight: 1.65 }}>
        <h2 style={{ fontSize: 24 }}>A web page from an ESP32</h2>
        <p>This is the ESP32 version of the Pi dashboard: join the network, print the address, answer requests for <code className="code-inline">/</code>. The simulator doesn’t run Wi-Fi boards yet, so try the same idea in the <Link to="/projects/pi-dashboard">Home dashboard on the Pi</Link> project, then upload this to a real ESP32.</p>
        <pre className="code-block">{ESP32_CODE}</pre>
        <div className="tip">Keep your network name and password in a separate secrets.h file, and leave that file out when you share your code.</div>
      </section>

      <LessonEnd lessonId={LESSON_ID} questions={QUIZ} />
    </div>
  )
}
