import { useEffect, useState } from 'react'
import Lesson from '../components/Lesson'
import { Choice, HoldButton, Prose, TryIt } from '../components/LessonKit'
import LessonCode from '../components/LessonCode'
import type { Question } from '../components/Quiz'

const ID = 'pullups'
type Setup = 'none' | 'external' | 'internal'

const QUIZ: Question[] = [
  { text: 'A button pin with no resistor and nothing pressed reads...', opts: ['Always HIGH', 'Always LOW', 'Random values'], right: 2, why: 'Nothing holds the pin at a voltage, so it "floats" and picks up electrical noise.' },
  { text: 'With a pull-up resistor, pressing a button wired to GND makes the pin read...', opts: ['HIGH', 'LOW'], right: 1, why: 'The button connects the pin straight to ground, which wins over the weak pull-up.' },
  { text: 'What does INPUT_PULLUP do?', opts: ['Turns on a resistor inside the Arduino', 'Makes the pin an output', 'Reads analog values'], right: 0, why: 'The Uno has a built-in pull-up resistor on each pin. INPUT_PULLUP switches it on, so you need no extra part.' },
]

/** What the pin reads for a setup and button state. */
function reading(setup: Setup, pressed: boolean): 0 | 1 {
  if (pressed) return 0
  if (setup === 'none') return Math.random() < 0.5 ? 0 : 1
  return 1
}

function Diagram({ setup, pressed, value }: { setup: Setup; pressed: boolean; value: 0 | 1 }) {
  const ink = '#0F172A'
  const pull = setup !== 'none'
  return (
    <svg viewBox="0 0 420 260" role="img" aria-label={`Pin 2 ${pull ? 'with a pull-up resistor to 5 volts' : 'with no resistor'}, and a button to ground that is ${pressed ? 'pressed' : 'not pressed'}. The pin reads ${value ? 'HIGH' : 'LOW'}.`} style={{ width: '100%', maxWidth: 460, height: 'auto' }}>
      <text x="200" y="22" fontFamily="Figtree Variable, sans-serif" fontSize="13" fontWeight="700" fill="#D93A30" textAnchor="middle">5 V</text>
      <line x1="150" y1="30" x2="250" y2="30" stroke={ink} strokeWidth="3" />
      {pull ? (
        <>
          <path d="M200 30 V54 L191 60 L209 70 L191 80 L209 90 L191 100 L209 110 L200 116 V130" fill="none" stroke={ink} strokeWidth="3" strokeLinejoin="round" />
          <text x="218" y="88" fontFamily="Figtree Variable, sans-serif" fontSize="12" fill="#4A5361">{setup === 'internal' ? 'built-in pull-up (inside the chip)' : '10 kΩ pull-up'}</text>
          {setup === 'internal' && <rect x="160" y="40" width="250" height="84" rx="8" fill="none" stroke="#0b37c4" strokeDasharray="5 4" />}
        </>
      ) : (
        <text x="200" y="88" fontFamily="Figtree Variable, sans-serif" fontSize="12" fill="#B42318" textAnchor="middle">no connection to 5 V</text>
      )}
      <line x1="60" y1="130" x2="200" y2="130" stroke={ink} strokeWidth="3" />
      {pull && <circle cx="200" cy="130" r="4" fill={ink} />}
      <rect x="10" y="114" width="50" height="32" rx="6" fill={value ? '#0b37c4' : '#4A5361'} />
      <text x="35" y="134" fontFamily="Figtree Variable, sans-serif" fontSize="12" fontWeight="700" fill="#fff" textAnchor="middle">pin 2</text>
      <line x1="200" y1="130" x2="200" y2="164" stroke={ink} strokeWidth="3" />
      {/* push button symbol */}
      <circle cx="200" cy="168" r="4" fill="none" stroke={ink} strokeWidth="2.5" />
      <circle cx="200" cy="210" r="4" fill="none" stroke={ink} strokeWidth="2.5" />
      <line x1={pressed ? 204 : 214} y1="166" x2={pressed ? 204 : 214} y2="212" stroke={ink} strokeWidth="3" style={{ transition: 'all 0.1s' }} />
      <line x1={pressed ? 204 : 214} y1="189" x2={pressed ? 222 : 232} y2="189" stroke={ink} strokeWidth="3" />
      <text x="244" y="193" fontFamily="Figtree Variable, sans-serif" fontSize="12" fill="#4A5361">button</text>
      <line x1="200" y1="214" x2="200" y2="232" stroke={ink} strokeWidth="3" />
      <line x1="180" y1="232" x2="220" y2="232" stroke={ink} strokeWidth="3" />
      <line x1="187" y1="239" x2="213" y2="239" stroke={ink} strokeWidth="3" />
      <line x1="194" y1="246" x2="206" y2="246" stroke={ink} strokeWidth="3" />
      <text x="230" y="244" fontFamily="Figtree Variable, sans-serif" fontSize="12" fill="#4A5361">GND (0 V)</text>
    </svg>
  )
}

export default function Pullups() {
  const [setup, setSetup] = useState<Setup>('external')
  const [pressed, setPressed] = useState(false)
  /** Readings since the circuit last changed. */
  const [log, setLog] = useState<(0 | 1)[]>([])

  // Sample the pin like loop() would, a few times a second.
  useEffect(() => {
    const id = setInterval(() => setLog(l => [...l.slice(-23), reading(setup, pressed)]), 180)
    return () => clearInterval(id)
  }, [setup, pressed])

  const change = (next: Setup) => { setSetup(next); setLog([]) }
  const press = (down: boolean) => {
    if (down === pressed) return
    setPressed(down)
    setLog([])
  }
  const steady = (v: 0 | 1, n: number) => log.length >= n && log.every(x => x === v)
  return <Lesson id={ID} goals={5} quiz={QUIZ} lead="A button seems simple: pressed or not. But an input pin needs help knowing what “not pressed” means.">
    <Prose>
      <h2>The floating pin problem</h2>
      <p>Wire a button from a pin to GND. Pressed, the pin is joined to 0 V and reads LOW. But when the button is up, the pin is connected to <em>nothing</em>. It “floats” and picks up stray electrical noise, so it reads HIGH and LOW at random.</p>
      <p>The fix is a <strong>pull-up resistor</strong> from the pin to 5 V. It gently holds the pin HIGH. Pressing the button connects the pin straight to ground, which easily wins, so it reads LOW.</p>
    </Prose>
    <TryIt lesson={ID} title="Catch a floating pin" goals={[
      ['Take the resistor away. Without pressing anything, catch the pin reading both H and L.', setup === 'none' && !pressed && log.includes(0) && log.includes(1)],
      ['Put the pull-up resistor in and get a steady row of H.', setup === 'external' && !pressed && steady(1, 6)],
      ['Hold the button to pull the pin LOW.', setup === 'external' && pressed && steady(0, 2)],
      ['Get the same steady H with INPUT_PULLUP and no extra parts.', setup === 'internal' && !pressed && steady(1, 6)],
    ]}>
      <Choice label="Pin 2 setup" value={setup} options={[['none', 'No resistor'], ['external', 'Pull-up resistor'], ['internal', 'INPUT_PULLUP']] as const} onChange={change} />
      <div className="side-by-side">
        <Diagram setup={setup} pressed={pressed} value={log.at(-1) ?? (pressed ? 0 : 1)} />
        <div className="stacked">
          <HoldButton pressed={pressed} onPress={press} />
          <p>digitalRead(2), a few times a second:</p>
          <div aria-hidden="true" className="samples">{log.map((v, i) => <span key={i} className={v ? 'on' : undefined}>{v ? 'H' : 'L'}</span>)}</div>
        </div>
      </div>
      <p className={`verdict ${setup === 'none' && !pressed ? 'bad' : ''}`} role="status">{pressed ? 'Pressed: the pin is joined to ground, so it reads LOW.' : setup === 'none' ? 'Not pressed: floating. The readings jump around at random.' : 'Not pressed: the pull-up holds the pin HIGH. Steady.'}</p>
    </TryIt>
    <Prose>
      <h2>The easy way: INPUT_PULLUP</h2>
      <p>Every Uno pin has a pull-up resistor built in. Switch it on in setup() and you need no extra part:</p>
      <pre className="code-block" tabIndex={0}>{`pinMode(2, INPUT_PULLUP);
// later, in loop():
if (digitalRead(2) == LOW) {
  // the button is pressed
}`}</pre>
      <p>Remember it is upside down: <strong>pressed reads LOW</strong>, not HIGH.</p>
    </Prose>
    <LessonCode lesson={ID} n={4} title="Fix a button" />
  </Lesson>
}
