import { useState } from 'react'
import { Link } from 'react-router-dom'
import LevelEyebrow from '../components/LevelEyebrow'
import LessonEnd from '../components/LessonEnd'
import '../labs/labs.css'
import type { Question } from '../components/Quiz'

const LESSON_ID = 'binary'

const QUIZ: Question[] = [
  { text: 'What is 0b0101 in normal (decimal) numbers?', opts: ['5', '101', '10'], right: 0, why: 'The 4 and the 1 places are on: 4 + 1 = 5.' },
  { text: 'What is the biggest number one byte (8 bits) can hold?', opts: ['8', '255', '1024'], right: 1, why: 'All eight bits on: 128 + 64 + 32 + 16 + 8 + 4 + 2 + 1 = 255. That is why analogWrite goes from 0 to 255.' },
  { text: 'What does bitRead(6, 1) give?', opts: ['0', '1', '6'], right: 1, why: '6 is 110 in binary. Counting from the right starting at 0, bit 1 is a 1.' },
  { text: 'What is 1 << 3?', opts: ['3', '4', '8'], right: 2, why: 'Shifting 1 left three places gives 1000 in binary, which is 8. Each shift left doubles the number.' },
]

const PLACES = [128, 64, 32, 16, 8, 4, 2, 1]

export default function Binary() {
  const [value, setValue] = useState(0b00101101)
  const hex = value.toString(16).toUpperCase().padStart(2, '0')
  return (
    <div className="page narrow">
      <div className="stack" style={{ gap: 10 }}>
        <LevelEyebrow concept={LESSON_ID} />
        <h1>Binary and bits</h1>
        <p className="lead">Inside a microcontroller every number is a row of tiny switches, each off or on. Learn to read them and lots of odd numbers, like 255 and 1023, suddenly make sense.</p>
      </div>

      <section className="stack" style={{ fontSize: 17, lineHeight: 1.65 }}>
        <h2 style={{ fontSize: 24 }}>Counting with two digits</h2>
        <p>In normal counting each place is worth ten times the one to its right: ones, tens, hundreds. <strong>Binary</strong> only has the digits 0 and 1, so each place is worth <strong>double</strong> the one to its right: 1, 2, 4, 8, 16 and so on. Each digit is a <strong>bit</strong>, and 8 bits make a <strong>byte</strong>.</p>
        <p>To read a binary number, add up the places that hold a 1. 1011 is 8 + 2 + 1 = 11.</p>
      </section>

      <section className="card stack" style={{ gap: 18 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
          <h2 style={{ fontSize: 22 }}>Flip the bits of a byte</h2>
          <span className="pill teal">Interactive</span>
        </div>
        <div className="byte-row" role="group" aria-label="One byte: click a bit to flip it">
          {PLACES.map((v, i) => {
            const on = (value & v) !== 0
            return (
              <button key={v} type="button" aria-pressed={on} aria-label={`Bit ${7 - i}, worth ${v}: ${on ? '1' : '0'}`} onClick={() => setValue(value ^ v)}>
                <span className="bit-led" />
                <span className="bit">{on ? 1 : 0}</span>
                <span className="place">{v}</span>
              </button>
            )
          })}
        </div>
        <dl className="lab-metrics" aria-live="polite">
          <div><dt>Decimal</dt><dd>{value}</dd></div>
          <div><dt>Binary</dt><dd>0b{value.toString(2).padStart(8, '0')}</dd></div>
          <div><dt>Hex</dt><dd>0x{hex}</dd></div>
        </dl>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button className="btn btn-ghost btn-tiny" onClick={() => setValue((value + 1) & 255)}>+1</button>
          <button className="btn btn-ghost btn-tiny" onClick={() => setValue((value << 1) & 255)}>Shift left (× 2)</button>
          <button className="btn btn-ghost btn-tiny" onClick={() => setValue(value >> 1)}>Shift right (÷ 2)</button>
          <button className="btn btn-ghost btn-tiny" onClick={() => setValue(255 - value)}>Flip all (~)</button>
          <button className="btn btn-ghost btn-tiny" onClick={() => setValue(0)}>Clear</button>
        </div>
        <p className="muted" style={{ fontSize: 14, margin: 0 }}>Try: what is the biggest number you can make? Press +1 when every bit is on.</p>
      </section>

      <section className="stack" style={{ fontSize: 17, lineHeight: 1.65 }}>
        <h2 style={{ fontSize: 24 }}>Why it matters</h2>
        <ul style={{ margin: 0, paddingLeft: 22 }}>
          <li><strong>255</strong> is a full byte, so analogWrite() takes 0 to 255.</li>
          <li><strong>1023</strong> is ten bits all on. The Uno’s analog-to-digital converter has 10 bits, so analogRead() gives 0 to 1023.</li>
          <li><strong>Hex</strong> (base 16) writes each group of 4 bits as one digit, 0–9 then A–F. I2C addresses like 0x27 are hex.</li>
          <li>Shift registers and displays take a byte where <strong>each bit switches one light</strong>.</li>
        </ul>
        <h2 style={{ fontSize: 24 }}>Bits in Arduino code</h2>
        <pre className="code-block">{`byte pattern = 0b00000110;   // write binary with 0b
bitRead(pattern, 1);         // 1: is bit 1 on?
pattern = pattern | 0b1000;  // | switches bit 3 on
pattern = pattern & ~0b0010; // & ~ switches bit 1 off
pattern = 1 << 5;            // just bit 5: 0b00100000`}</pre>
        <p>Use it: the <Link to="/projects/logic-lab">Logic gate lab</Link> counts with switches, and <Link to="/projects/shift-register">Eight LEDs, three pins</Link> shows a byte on real LEDs.</p>
      </section>

      <LessonEnd lessonId={LESSON_ID} questions={QUIZ} />
    </div>
  )
}
