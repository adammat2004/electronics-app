import { useState } from 'react'
import Lesson from '../components/Lesson'
import { Prose, Slide, TryIt } from '../components/LessonKit'
import LessonCode from '../components/LessonCode'
import type { Question } from '../components/Quiz'

const ID = 'analog-read'

const QUIZ: Question[] = [
  { text: 'A0 has 5 V on it. What does analogRead(A0) give?', opts: ['5', '255', '1023'], right: 2, why: 'The Uno’s converter is 10-bit: 0 V reads 0 and 5 V reads 1023.' },
  { text: 'analogRead gives 512. Roughly what voltage is on the pin?', opts: ['0.5 V', '2.5 V', '5 V'], right: 1, why: '512 is about halfway to 1023, so about half of 5 V.' },
  { text: 'In Arduino code, what is 5 / 1023?', opts: ['0', '0.0049', 'An error'], right: 0, why: 'Two whole numbers give a whole-number answer, rounded down. Write 5.0 / 1023.0 to keep the decimals.' },
  { text: 'What must setup() contain before Serial.println will work?', opts: ['pinMode(0, OUTPUT);', 'Serial.begin(9600);', 'Nothing'], right: 1, why: 'Serial.begin starts the connection and sets its speed. The Serial Monitor must use the same speed.' },
]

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
  const [volts, setVolts] = useState(3.2)
  const reading = Math.round((volts / 5) * 1023)
  return <Lesson id={ID} goals={4} quiz={QUIZ} lead="Digital pins only see HIGH or LOW. The six analog pins, A0 to A5, measure any voltage from 0 to 5 V and turn it into a number your code can use.">
    <Prose>
      <h2>From volts to a number</h2>
      <p>Inside the Uno is an <strong>analog-to-digital converter</strong> (ADC). It compares the pin’s voltage with 5 V and gives back a 10-bit number: <strong>0</strong> for 0 V up to <strong>1023</strong> for 5 V. Each step is about 4.9 millivolts.</p>
      <div className="formula">reading = volts ÷ 5 × 1023</div>
    </Prose>
    <TryIt lesson={ID} title="Turn a voltage into a number" goals={[
      ['A sensor reads 205. Work out the voltage on the pin, then set it.', reading === 205],
      ['Find the voltage that gives 512, just over halfway.', reading === 512],
      ['Switch on all ten bits.', reading === 1023],
    ]}>
      <div className="lab-controls"><Slide label="Voltage on A0" value={volts} min={0} max={5} step={0.01} text={`${volts.toFixed(2)} V`} onChange={setVolts} /></div>
      <div className="side-by-side">
        <dl className="lab-metrics" aria-live="polite"><div><dt>analogRead(A0)</dt><dd>{reading}</dd></div></dl>
        <div className="stack" style={{ gap: 6 }}>
          <p>The same number in 10 bits</p>
          <Bits value={reading} />
        </div>
      </div>
    </TryIt>
    <Prose>
      <h2>The serial monitor</h2>
      <p>Your sketch can send text back to the laptop over the USB cable. <code className="code-inline">Serial.begin(9600)</code> in setup() opens the connection at 9600 bits per second. Then <code className="code-inline">Serial.print(x)</code> sends a value and <code className="code-inline">Serial.println(x)</code> sends it and starts a new line. In the Arduino IDE you read it in Tools › Serial Monitor; here it appears under the code.</p>
      <p>It’s the best way to see what your sensors are doing, and to find bugs. To print the voltage in place of the raw number, turn the sum around:</p>
      <pre className="code-block" tabIndex={0}>{`int reading = analogRead(A0);
float volts = reading * (5.0 / 1023.0);
Serial.print(volts);
Serial.println(" V");`}</pre>
      <div className="tip">Write 5.0, not 5. With two whole numbers, C++ throws away the decimals and 5 / 1023 gives 0.</div>
    </Prose>
    <LessonCode lesson={ID} n={3} title="React to a reading" />
  </Lesson>
}
