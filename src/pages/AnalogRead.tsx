import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import LessonEnd from '../components/LessonEnd'
import type { Question } from '../components/Quiz'
import SerialMonitor from '../components/SerialMonitor'
import { appendSerial } from '../sim/serial'
import { parseSketch, runProgram } from '../sim/sketch'
import { potReading } from '../sim/analog'

const LESSON_ID = 'analog-read'

const QUIZ: Question[] = [
  { text: 'A0 has 5 V on it. What does analogRead(A0) give?', opts: ['5', '255', '1023'], right: 2, why: 'The Uno’s converter is 10-bit: 0 V reads 0 and 5 V reads 1023.' },
  { text: 'analogRead gives 512. Roughly what voltage is on the pin?', opts: ['0.5 V', '2.5 V', '5 V'], right: 1, why: '512 is about halfway to 1023, so about half of 5 V.' },
  { text: 'In Arduino code, what is 5 / 1023?', opts: ['0', '0.0049', 'An error'], right: 0, why: 'Two whole numbers give a whole-number answer, rounded down. Write 5.0 / 1023.0 to keep the decimals.' },
  { text: 'What must setup() contain before Serial.println will work?', opts: ['pinMode(0, OUTPUT);', 'Serial.begin(9600);', 'Nothing'], right: 1, why: 'Serial.begin starts the connection and sets its speed. The Serial Monitor must use the same speed.' },
]

const SKETCH = `void setup() {
  Serial.begin(9600);
}

void loop() {
  int reading = analogRead(A0);
  float volts = reading * (5.0 / 1023.0);
  Serial.print(reading);
  Serial.print(" = ");
  Serial.print(volts);
  Serial.println(" V");
  delay(250);
}`

function Bits({ value }: { value: number }) {
  const bits = value.toString(2).padStart(10, '0').split('')
  return (
    <div aria-label={`In binary: ${bits.join('')}`} style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
      {bits.map((b, i) => (
        <span key={i} style={{ width: 28, height: 34, borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--mono)', fontWeight: 700, background: b === '1' ? 'var(--teal)' : 'var(--soft)', color: b === '1' ? '#fff' : 'var(--muted)' }}>{b}</span>
      ))}
    </div>
  )
}

export default function AnalogRead() {
  const [volts, setVolts] = useState(2.5)
  const reading = Math.round((volts / 5) * 1023)

  const [pot, setPotState] = useState(0.3)
  const potRef = useRef(pot)
  const setPot = (v: number) => {
    potRef.current = v
    setPotState(v)
  }
  const [serial, setSerial] = useState('')
  const [running, setRunning] = useState(false)
  const runner = useRef<{ stop: () => void } | null>(null)
  const program = useMemo(() => {
    const r = parseSketch(SKETCH)
    if (!r.ok) throw new Error(r.error.message)
    return r.program
  }, [])
  const stop = () => {
    runner.current?.stop()
    runner.current = null
    setRunning(false)
  }
  const run = () => {
    stop()
    setSerial('')
    setRunning(true)
    runner.current = runProgram(program, { onPins: () => {}, readAnalog: (pin) => (pin === 14 ? potReading(potRef.current) : null), onSerial: (t) => setSerial((s) => appendSerial(s, t)) })
  }
  useEffect(() => () => runner.current?.stop(), [])

  return (
    <div className="page narrow">
      <div className="stack" style={{ gap: 10 }}>
        <Link to="/path" className="eyebrow">Level 3 · Sensors and analog</Link>
        <h1>Analog read and the serial monitor</h1>
        <p className="lead">Digital pins only see HIGH or LOW. The six analog pins, A0 to A5, measure any voltage from 0 to 5 V and turn it into a number your code can use.</p>
      </div>

      <section className="stack" style={{ fontSize: 17, lineHeight: 1.65 }}>
        <p>Inside the Uno is an <strong>analog-to-digital converter</strong> (ADC). It compares the pin’s voltage with 5 V and gives back a 10-bit number: <strong>0</strong> for 0 V up to <strong>1023</strong> for 5 V. Each step is about 4.9 millivolts.</p>
      </section>

      <section className="card stack" style={{ gap: 16 }}>
        <h2 style={{ fontSize: 22 }}>Turn a voltage into a number</h2>
        <div className="stack" style={{ gap: 4 }}>
          <label htmlFor="ar-v" style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600, fontSize: 15 }}>Voltage on A0 <span style={{ fontFamily: 'var(--mono)' }}>{volts.toFixed(2)} V</span></label>
          <input id="ar-v" type="range" min={0} max={5} step={0.01} value={volts} onChange={(e) => setVolts(Number(e.target.value))} />
        </div>
        <div style={{ display: 'flex', gap: 24, alignItems: 'center', flexWrap: 'wrap' }}>
          <div aria-live="polite">
            <div className="muted" style={{ fontSize: 13, fontWeight: 600 }}>analogRead(A0)</div>
            <div style={{ fontFamily: 'var(--mono)', fontSize: 36, fontWeight: 700 }}>{reading}</div>
          </div>
          <div className="stack" style={{ gap: 6 }}>
            <div className="muted" style={{ fontSize: 13, fontWeight: 600 }}>The same number in 10 bits</div>
            <Bits value={reading} />
          </div>
        </div>
        <div className="tip">To get the voltage back in code: volts = reading × (5.0 ÷ 1023.0). Use the .0 so the maths keeps its decimals.</div>
      </section>

      <section className="stack" style={{ fontSize: 17, lineHeight: 1.65 }}>
        <h2 style={{ fontSize: 24 }}>The serial monitor</h2>
        <p>Your sketch can send text back to the laptop over the USB cable. <code>Serial.begin(9600)</code> in setup() opens the connection at 9600 bits per second. Then <code>Serial.print(x)</code> sends a value and <code>Serial.println(x)</code> sends it and starts a new line. In the Arduino IDE you read it in Tools › Serial Monitor; here it appears in the dark panel.</p>
        <p>It’s the best way to see what your sensors are doing, and to find bugs.</p>
      </section>

      <section className="card stack" style={{ gap: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <h2 style={{ fontSize: 22 }}>Watch a potentiometer</h2>
          {running ? <button type="button" className="btn btn-ghost" onClick={stop}>Stop</button> : <button type="button" className="btn btn-amber" onClick={run}>Run</button>}
        </div>
        <pre className="code-snippet">{SKETCH}</pre>
        <div className="sensor">
          <label htmlFor="ar-pot">Potentiometer knob</label>
          <input id="ar-pot" type="range" min={0} max={100} value={Math.round(pot * 100)} onChange={(e) => setPot(Number(e.target.value) / 100)} />
          <output htmlFor="ar-pot">{Math.round(pot * 100)}%</output>
        </div>
        <SerialMonitor text={serial} onClear={() => setSerial('')} running={running} />
      </section>

      <LessonEnd lessonId={LESSON_ID} questions={QUIZ} />
    </div>
  )
}
