import { useState } from 'react'
import { Link } from 'react-router-dom'
import Lesson from '../components/Lesson'
import { Metrics, Pick, Prose, Slide, TryIt } from '../components/LessonKit'
import { Sym, Wire } from '../components/Symbols'
import type { Question } from '../components/Quiz'

const ID = 'diodes'
const TYPES = { silicon: ['Silicon (1N4148)', .7], schottky: ['Schottky (1N5819)', .3], red: ['Red LED', 2], blue: ['Blue LED', 3] } as const
type Kind = keyof typeof TYPES
const QUIZ: Question[] = [
  { text: 'A silicon diode carries current from 5 V to your circuit. What voltage does the circuit get?', opts: ['5 V', 'About 4.3 V', '0.7 V'], right: 1, why: 'The diode keeps about 0.7 V for itself.' },
  { text: 'Why does a blue LED stay dark on a 1.5 V cell with no other parts?', opts: ['It needs about 3 V before it conducts', 'It’s always in backwards', 'It needs an Arduino'], right: 0, why: 'Below its forward voltage almost no current flows, so there is no light.' },
  { text: 'Which end of a diode has the painted stripe?', opts: ['Anode, where current enters', 'Cathode, where current leaves'], right: 1, why: 'The stripe matches the bar on the symbol.' },
  { text: 'Why choose a Schottky diode to protect a battery-powered circuit?', opts: ['It wastes less voltage', 'It works both ways round', 'It stores charge'], right: 0, why: 'It drops around 0.3 V instead of 0.7 V, so more of the battery reaches the circuit.' },
]

export default function Diodes() {
  const [volts, setVolts] = useState(0)
  const [kind, setKind] = useState<Kind>('silicon')
  const [reversed, setReversed] = useState(false)
  const [flipped, setFlipped] = useState(false)
  const [guard, setGuard] = useState(false)
  const drop = TYPES[kind][1]
  const led = kind === 'red' || kind === 'blue'
  const mA = reversed ? 0 : Math.max(0, volts - drop) / 220 * 1000
  const on = mA > 0
  const across = on ? drop : volts
  const board = flipped ? guard ? 'safe' : 'burnt' : 'on'
  const colour = kind === 'blue' ? '#3b7bff' : '#ff4b3b'
  return <Lesson id={ID} goals={4} quiz={QUIZ} lead="A diode is a one-way valve for current. It opens once you push hard enough in the right direction, and stays shut in the other.">
    <Prose>
      <h2>Forward voltage</h2>
      <p>Push current from the <strong>anode</strong> to the <strong>cathode</strong> (the striped end) and nothing much happens until you reach the diode’s <strong>forward voltage</strong>. Past that point it conducts freely, and the voltage across it hardly rises. That’s why it needs a resistor: something else has to limit the current.</p>
      <div className="formula">I = (V supply − V forward) ÷ R</div>
    </Prose>
    <TryIt lesson={ID} title="Find the switch-on point" goals={[
      ['Raise the supply until the silicon diode conducts.', kind === 'silicon' && on],
      ['Turn a diode around at 5 V and confirm no current flows.', reversed && volts === 5],
      ['Light the blue LED.', kind === 'blue' && on],
    ]}>
      <svg className="lab-diagram" viewBox="0 0 600 245" role="img" aria-label={`${volts} volts through a 220 ohm resistor and ${reversed ? 'a reversed' : 'a'} ${TYPES[kind][0]}. ${mA.toFixed(1)} milliamps.`}>
        <Wire mA={mA} d="M100 95V50H200" /><Wire mA={mA} d="M280 50H350" /><Wire mA={mA} d="M430 50H510V200H100V175" />
        <Sym kind="battery" x={100} y={135} rot={90} /><Sym kind="resistor" x={240} y={50} />
        {led && on && <circle cx="390" cy="50" r="42" fill={colour} opacity={Math.min(.5, .15 + mA / 30)} />}
        <Sym kind={led ? 'led' : 'diode'} x={390} y={50} rot={reversed ? 180 : 0} color={on ? '#0c7a58' : undefined} />
        <text x="130" y="140">{volts.toFixed(1)} V</text><text x="240" y="84" textAnchor="middle">220 Ω</text>
        <text x="390" y="110" textAnchor="middle">{across.toFixed(1)} V across it</text><text x="305" y="224" textAnchor="middle">{mA.toFixed(1)} mA</text>
      </svg>
      <div className="lab-controls">
        <Slide label="Supply" value={volts} min={0} max={5} step={.1} unit="V" onChange={setVolts} />
        <Pick label="Diode" value={kind} options={(Object.keys(TYPES) as Kind[]).map(k => [k, TYPES[k][0]] as const)} onChange={setKind} />
        <button type="button" className="btn btn-ghost" onClick={() => setReversed(!reversed)}>{reversed ? 'Turn forward' : 'Reverse it'}</button>
      </div>
      <Metrics items={[['Diode voltage', `${across.toFixed(1)} V`], ['Resistor voltage', `${(volts - across).toFixed(1)} V`], ['Current', `${mA.toFixed(1)} mA`]]} />
      <p className="lab-note">Forward voltages are typical values. In a real diode the current rises along a steep curve rather than switching at one exact voltage.</p>
    </TryIt>
    <Prose>
      <h2>Protect against a backwards battery</h2>
      <p>Put a battery in the wrong way round and current pushes backwards through your chips. A single diode in the positive wire blocks it.</p>
    </Prose>
    <TryIt lesson={ID} first={3} title="Save the board" goals={[['Fit the diode, then put the battery in backwards. The board should survive.', board === 'safe']]}>
      <svg className="lab-diagram" viewBox="0 0 600 215" role="img" aria-label={`Battery ${flipped ? 'backwards' : 'correct'}, protection diode ${guard ? 'fitted' : 'missing'}. The board is ${board === 'burnt' ? 'damaged' : board === 'safe' ? 'off but safe' : 'running'}.`}>
        <Wire mA={board === 'safe' ? 0 : flipped ? -9 : 9} d="M100 70V45H200" /><Wire mA={board === 'safe' ? 0 : flipped ? -9 : 9} d={guard ? 'M280 45H370' : 'M200 45H370'} /><Wire mA={board === 'safe' ? 0 : flipped ? -9 : 9} d="M370 165H100V150" />
        <Sym kind="battery" x={100} y={110} rot={flipped ? 270 : 90} />
        {guard && <Sym kind="diode" x={240} y={45} />}
        <rect x="370" y="25" width="150" height="160" rx="12" fill={board === 'burnt' ? '#5b4038' : '#16785f'} />
        <rect x="410" y="65" width="70" height="55" rx="5" fill="#1d2230" />
        <circle cx="395" cy="160" r="8" fill={board === 'on' ? '#6dff9f' : '#23493e'} />
        {board === 'burnt' && <path d="M430 60q-14-16 0-30M448 60q-14-16 0-30M466 60q-14-16 0-30" stroke="#8a8f9c" strokeWidth="4" fill="none" />}
        <text x="130" y="115">{flipped ? 'Backwards' : '9 V'}</text>
        <text x="445" y="150" textAnchor="middle" style={{ fill: 'white' }}>{board === 'on' ? 'Running' : board === 'safe' ? 'Off, safe' : 'Damaged'}</text>
      </svg>
      <div className="lab-controls">
        <button type="button" className="btn btn-ghost" onClick={() => setFlipped(!flipped)}>Turn battery around</button>
        <label className="inline"><input type="checkbox" checked={guard} onChange={e => setGuard(e.target.checked)} />Protection diode</label>
      </div>
      <p className={`verdict ${board === 'burnt' ? 'bad' : board === 'safe' ? 'good' : ''}`}>{board === 'burnt' ? 'Reverse current has damaged the chip. This one can’t be undone in real life.' : board === 'safe' ? 'The diode blocks the reversed battery. Turn it back and the board starts normally.' : guard ? 'Running, with a small voltage lost across the diode.' : 'Running, but nothing protects it from a mistake.'}</p>
    </TryIt>
    <Prose>
      <h2>Where next</h2>
      <p>Diodes also catch the voltage spike from a motor, as in the <Link to="/projects/fan">Smart fan controller</Link>, hold a voltage steady in reverse (<Link to="/theory/zener">Zener diodes</Link>) and turn AC into DC (<Link to="/theory/rectifiers">rectifiers</Link>).</p>
    </Prose>
  </Lesson>
}
