import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import CodeEditor from '../components/CodeEditor'
import Lesson from '../components/Lesson'
import { Prose, TryIt } from '../components/LessonKit'
import type { Question } from '../components/Quiz'
import SerialMonitor from '../components/SerialMonitor'
import { appendSerial } from '../sim/serial'
import ArduinoUno from '../components/hardware/ArduinoUno'
import RaspberryPi from '../components/hardware/RaspberryPi'
import { Led } from '../components/hardware/Parts'
import { PI_H, PI_W, UNO_W } from '../components/hardware/geometry'
import { parseSketch, runProgram } from '../sim/sketch'
import { parsePython, runPython } from '../sim/python'
import { tmp36Reading } from '../sim/analog'

const ID = 'pi-serial'

const QUIZ: Question[] = [
  { text: 'What does the Pi use to talk to the Arduino here?', opts: ['The USB cable', 'Wi-Fi', 'The GPIO header'], right: 0, why: 'The same USB cable that powers the Arduino carries serial data both ways.' },
  { text: 'Both sides must agree on...', opts: ['The baud rate (9600)', 'The pin numbers', 'The programming language'], right: 0, why: 'Serial.begin(9600) and serial.Serial(..., 9600) must match, or the data comes through as garbage.' },
  { text: 'Why does the Python code call .decode().strip() on each line?', opts: ['To turn raw bytes into text and remove the newline', 'To make it faster', 'To check the temperature'], right: 0, why: 'readline() gives raw bytes ending in a newline. decode() makes it text and strip() trims the end so float() can read it.' },
]

const ARDUINO = `// Arduino: send the temperature once a second
void setup() {
  Serial.begin(9600);
}

void loop() {
  int reading = analogRead(A0);
  float tempC = (reading * (5.0 / 1023.0) - 0.5) * 100.0;
  Serial.println(tempC);
  delay(1000);
}
`

const PYTHON = `# Pi: read each line the Arduino sends
import serial
from gpiozero import LED

arduino = serial.Serial('/dev/ttyACM0', 9600, timeout=2)
warning = LED(17)

while True:
    line = arduino.readline().decode().strip()
    if line == '':
        continue
    temp = float(line)
    print('Temperature:', temp)
    if temp > 25:
        warning.on()
    else:
        warning.off()
`

export default function PiSerial() {
  const [ino, setIno] = useState(ARDUINO)
  const [py, setPy] = useState(PYTHON)
  const [temp, setTempState] = useState(22)
  const tempRef = useRef(temp)
  const setTemp = (v: number) => {
    tempRef.current = v
    setTempState(v)
  }
  const [running, setRunning] = useState(false)
  const [sent, setSent] = useState('')
  const [term, setTerm] = useState('')
  const [led, setLed] = useState(false)
  const [errors, setErrors] = useState<{ ino?: { line: number; message: string }; py?: { line: number; message: string } }>({})
  const runners = useRef<{ stop: () => void }[]>([])
  const pInfo = useMemo(() => parseSketch(ino), [ino])
  const pPy = useMemo(() => parsePython(py), [py])

  const stop = () => {
    runners.current.forEach((r) => r.stop())
    runners.current = []
    setRunning(false)
  }
  useEffect(() => () => runners.current.forEach((r) => r.stop()), [])

  const run = () => {
    stop()
    if (!pInfo.ok || !pPy.ok) return
    setSent('')
    setTerm('')
    setErrors({})
    setLed(false)
    const queue: string[] = []
    let partial = ''
    runners.current.push(
      runProgram(pInfo.program, {
        onPins: () => {},
        readAnalog: (pin) => (pin === 14 ? tmp36Reading(tempRef.current) : null),
        onSerial: (t) => {
          setSent((s) => appendSerial(s, t))
          partial += t
          const lines = partial.split('\n')
          partial = lines.pop() ?? ''
          queue.push(...lines)
        },
        onError: (e) => {
          setErrors((x) => ({ ...x, ino: e }))
          stop()
        },
      }),
      runPython(pPy.program, {
        onPins: (pins) => setLed(!!pins[17]?.high),
        onOutput: (t) => setTerm((s) => appendSerial(s, t)),
        readSerialLine: () => queue.shift() ?? null,
        onError: (e) => {
          setErrors((x) => ({ ...x, py: e }))
          stop()
        },
        onDone: () => stop(),
      }),
    )
    setRunning(true)
  }

  // The last few temperatures the Pi printed, to tell a new threshold from the old one.
  const recent = [...term.matchAll(/Temperature: (-?[\d.]+)\n/g)].slice(-2).map(m => Number(m[1]))
  const mild = recent.length === 2 && recent.every(t => t > 26 && t < 30)
  const W = 40 + PI_W + 120 + UNO_W + 40
  return <Lesson id={ID} goals={3} quiz={QUIZ} lead="Plug an Arduino into a Pi’s USB port and the two can send each other lines of text. The Arduino reads the sensor; the Pi decides what to do with it.">
    <TryIt lesson={ID} title="Run both" goals={[
      ['Run the two programs and get a temperature across to the Pi.', running && recent.length > 0],
      ['Warm the sensor until the Pi switches on its warning LED.', running && led],
      ['Change the Python so it only warns above 30 °C. Prove it: at 28 °C the LED should stay off.', running && !led && mild],
    ]}>
      <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
        {running ? <button type="button" className="btn btn-ghost" onClick={stop}>Stop</button> : <button type="button" className="btn btn-primary" onClick={run} disabled={!pInfo.ok || !pPy.ok}>Run</button>}
        <span className="muted" style={{ fontSize: 14 }} aria-live="polite">{running ? 'Running' : pInfo.ok && pPy.ok ? 'Stopped' : 'Fix the code to run'}</span>
      </div>
      <svg viewBox={`0 0 ${W} ${PI_H + 70}`} role="img" aria-label={`A Raspberry Pi connected by USB cable to an Arduino Uno. The LED on the Pi's GPIO17 is ${led ? 'on' : 'off'}.`} style={{ width: '100%', height: 'auto', maxHeight: 250, background: '#EDEBE4', borderRadius: 5 }}>
        <RaspberryPi x={40} y={40} labels={false} act={running} />
        <ArduinoUno x={40 + PI_W + 120} y={40} ledL={false} />
        <path d={`M${40 + PI_W + 6} ${40 + 137} C${40 + PI_W + 70} ${40 + 137}, ${40 + PI_W + 60} ${40 + 113}, ${40 + PI_W + 102} ${40 + 113}`} fill="none" stroke="#5B6068" strokeWidth="7" strokeLinecap="round" />
        <text x={40 + PI_W + 60} y={40 + 175} textAnchor="middle" fontSize="12" fontFamily="Figtree Variable, Arial, sans-serif" fill="#4A5361">USB cable</text>
        <text x={40 + PI_W + 60} y={40 + 190} textAnchor="middle" fontSize="12" fontFamily="Figtree Variable, Arial, sans-serif" fill="#4A5361">power + data</text>
        <Led anode={{ x: 40 + PI_W + 54, y: 70 }} cathode={{ x: 40 + PI_W + 67, y: 70 }} brightness={led ? 1 : 0} />
        <text x={40 + PI_W + 60} y={88} textAnchor="middle" fontSize="11" fontFamily="Figtree Variable, Arial, sans-serif" fill="#4A5361">GPIO17 LED</text>
      </svg>
      <div className="sensor">
        <label htmlFor="ps-temp">Temperature at the Arduino</label>
        <input id="ps-temp" type="range" min={-10} max={50} value={temp} onChange={(e) => setTemp(Number(e.target.value))} aria-valuetext={`${temp} degrees Celsius`} />
        <output htmlFor="ps-temp">{temp} °C (TMP36 on A0)</output>
      </div>
      <div className="row" style={{ gap: 14 }}>
        <div className="stack" style={{ flex: '1 1 320px', gap: 10, minWidth: 0 }}>
          <CodeEditor fileName="send_temp.ino" value={ino} onChange={(v) => { stop(); setIno(v) }} error={pInfo.ok ? errors.ino ?? null : pInfo.error} />
          <SerialMonitor text={sent} onClear={() => setSent('')} running={running} title="Arduino sends" />
        </div>
        <div className="stack" style={{ flex: '1 1 320px', gap: 10, minWidth: 0 }}>
          <CodeEditor fileName="read_temp.py" value={py} onChange={(v) => { stop(); setPy(v) }} error={pPy.ok ? errors.py ?? null : pPy.error} />
          <SerialMonitor text={term} onClear={() => setTerm('')} running={running} title="Pi terminal" />
        </div>
      </div>
    </TryIt>
    <Prose>
      <h2>Doing it for real</h2>
      <ol>
        <li>Upload the Arduino sketch from your laptop, with the TMP36 wired as in the <Link to="/projects/thermometer">Thermometer</Link> project.</li>
        <li>Plug the Arduino into one of the Pi’s USB ports. It shows up as <code className="code-inline">/dev/ttyACM0</code> (check with <code className="code-inline">ls /dev/tty*</code>).</li>
        <li>On the Pi, install the serial library: <code className="code-inline">sudo apt install python3-serial</code>.</li>
        <li>Run the Python script with <code className="code-inline">python3 read_temp.py</code>. Each second a new temperature appears.</li>
      </ol>
      <div className="tip">The Arduino resets when the Pi opens the port, so the first line can be half a reading. That’s why the script skips empty lines; add a try/except around float() to skip garbled ones too.</div>
    </Prose>
  </Lesson>
}
