import { useState } from 'react'
import { Link } from 'react-router-dom'
import Lesson from '../components/Lesson'
import { Choice, Metrics, Pick, Prose, TryIt } from '../components/LessonKit'
import LessonCode from '../components/LessonCode'
import type { Question } from '../components/Quiz'

const ID = 'digital-pins'

const QUIZ: Question[] = [
  { text: 'On an Arduino Uno, what voltage is a pin set to HIGH?', opts: ['About 0 V', 'About 3.3 V', 'About 5 V'], right: 2, why: 'The Uno runs at 5 V, so HIGH is about 5 V. (A Raspberry Pi uses 3.3 V.)' },
  { text: 'To read a button, the pin should be set as...', opts: ['OUTPUT', 'INPUT or INPUT_PULLUP'], right: 1, why: 'An input pin listens for a voltage instead of making one.' },
  { text: 'digitalRead() gives back...', opts: ['A number from 0 to 1023', 'HIGH or LOW', 'A voltage like 2.7'], right: 1, why: 'Digital means two states only. Reading in-between voltages needs analogRead(), in the Sensors and analog level.' },
]

function Meter({ volts }: { volts: number }) {
  const angle = -60 + (volts / 5) * 120
  return (
    <svg viewBox="0 0 200 130" role="img" aria-label={`Meter reading ${volts.toFixed(1)} volts`} style={{ width: 200, height: 'auto' }}>
      <rect x="4" y="4" width="192" height="122" rx="14" fill="#F5C518" stroke="#C99E00" strokeWidth="2" />
      <rect x="18" y="16" width="164" height="70" rx="6" fill="#DDE5D1" stroke="#9AA58C" />
      <path d="M51.5 52 A56 56 0 0 1 148.5 52" fill="none" stroke="#4A5361" strokeWidth="2" />
      <circle cx="100" cy="80" r="4" fill="#0F172A" />
      {[0, 1, 2, 3, 4, 5].map((v) => {
        const a = ((-60 + v * 24) * Math.PI) / 180
        return (
          <g key={v}>
            <line x1={100 + Math.sin(a) * 50} y1={80 - Math.cos(a) * 50} x2={100 + Math.sin(a) * 58} y2={80 - Math.cos(a) * 58} stroke="#4A5361" strokeWidth="2" />
            <text x={100 + Math.sin(a) * 40} y={83 - Math.cos(a) * 40} fontSize="9" textAnchor="middle" fill="#0F172A" fontFamily="Figtree Variable, sans-serif">{v}</text>
          </g>
        )
      })}
      <line x1="100" y1="80" x2={100 + Math.sin((angle * Math.PI) / 180) * 54} y2={80 - Math.cos((angle * Math.PI) / 180) * 54} stroke="#D93A30" strokeWidth="2.5" strokeLinecap="round" style={{ transition: 'all 0.3s' }} />
      <text x="100" y="112" fontSize="16" fontWeight="700" textAnchor="middle" fill="#0F172A" fontFamily="JetBrains Mono, monospace">{volts.toFixed(1)} V</text>
    </svg>
  )
}

const SOURCES = [['none', 'Nothing'], ['5V', '5 V'], ['3V', '3.3 V'], ['GND', 'GND']] as const

export default function DigitalPins() {
  const [high, setHigh] = useState(false)
  const [lit, setLit] = useState(false)
  const [source, setSource] = useState<typeof SOURCES[number][0]>('none')
  const read = source === 'none' ? 'Random' : source === 'GND' ? 'LOW' : 'HIGH'
  return <Lesson id={ID} goals={5} quiz={QUIZ} lead="Each numbered pin on an Arduino is a tiny switch your code controls. It is either on or off, nothing in between.">
    <Prose>
      <h2>Two states</h2>
      <p><strong>HIGH</strong> means the pin is connected to 5 V. <strong>LOW</strong> means it is connected to 0 V, the same as GND. Computers call these 1 and 0. That is what “digital” means.</p>
    </Prose>
    <TryIt lesson={ID} title="Drive an output" goals={[
      ['Light the LED on pin 13.', high],
      ['Switch it off again, and check what the meter says.', lit && !high],
    ]}>
      <Choice label="Pin 13" value={high} options={[[false, 'LOW'], [true, 'HIGH']] as const} onChange={v => { setHigh(v); if (v) setLit(true) }} />
      <pre className="code-snippet">digitalWrite(13, {high ? 'HIGH' : 'LOW'});</pre>
      <div style={{ display: 'flex', gap: 28, alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap' }}>
        <Meter volts={high ? 5 : 0} />
        <svg viewBox="0 0 80 110" aria-hidden="true" style={{ width: 70 }}>
          {high && <circle cx="40" cy="38" r="36" fill="#FF3B30" opacity="0.25" />}
          <path d="M22 66 V38 a18 18 0 0 1 36 0 V66 z" fill={high ? '#FF3B30' : '#8E2A23'} />
          <rect x="18" y="64" width="44" height="7" rx="2" fill={high ? '#E0362C' : '#6E201B'} />
          <line x1="32" y1="71" x2="32" y2="108" stroke="#A9AEB5" strokeWidth="3" />
          <line x1="48" y1="71" x2="48" y2="100" stroke="#A9AEB5" strokeWidth="3" />
        </svg>
      </div>
      <p className="verdict" role="status">{high ? 'Pin 13 is at 5 V. Current flows through the LED to ground, so it lights.' : 'Pin 13 is at 0 V, the same as ground. No voltage difference, so no current and no light.'}</p>
    </TryIt>
    <LessonCode lesson={ID} n={2} title="Send a signal with an output" />
    <Prose>
      <h2>Outputs and inputs</h2>
      <p>A pin set with <code className="code-inline">pinMode(pin, OUTPUT)</code> <strong>drives</strong> a voltage: that is how Blink lights an LED.</p>
      <p>A pin set with <code className="code-inline">pinMode(pin, INPUT)</code> <strong>listens</strong> instead. <code className="code-inline">digitalRead(pin)</code> tells you whether something outside is holding it near 5 V (HIGH) or near 0 V (LOW). That is how an Arduino notices a button press.</p>
    </Prose>
    <TryIt lesson={ID} first={3} title="Listen with an input" goals={[
      ['Make digitalRead(7) return HIGH.', read === 'HIGH'],
      ['Make it return LOW.', read === 'LOW'],
    ]}>
      <div className="lab-controls"><Pick label="Wire from pin 7 to" value={source} options={SOURCES} onChange={setSource} /></div>
      <Metrics items={[['pinMode', 'INPUT'], ['Voltage on pin 7', source === 'none' ? 'Drifting' : source === '5V' ? '5.0 V' : source === '3V' ? '3.3 V' : '0.0 V'], ['digitalRead(7)', read, source === 'none' ? 'bad' : 'good']]} />
      <p className="verdict" role="status">{source === 'none' ? 'With no wire, nothing decides the voltage. The pin floats and reads HIGH or LOW at random.'
        : source === 'GND' ? 'Joined to ground, the pin is at 0 V, so it reads LOW.'
        : source === '3V' ? 'An Uno counts anything above about 3 V as HIGH, so 3.3 V only just makes it.' : 'Joined to 5 V, the pin reads HIGH.'}</p>
    </TryIt>
    <Prose>
      <div className="tip">A Raspberry Pi works the same way, but HIGH is 3.3 V. Never connect a 5 V signal straight to a Pi pin.</div>
      <p>A floating pin is a real problem for buttons. <Link to="/theory/pullups">Pull-up resistors</Link> solve it.</p>
    </Prose>
  </Lesson>
}
