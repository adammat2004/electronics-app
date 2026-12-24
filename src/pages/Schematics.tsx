import { useState } from 'react'
import { Link } from 'react-router-dom'
import Lesson from '../components/Lesson'
import { Prose, TryIt } from '../components/LessonKit'
import { Dot, Sym, Wire, type SymbolKind } from '../components/Symbols'
import type { Question } from '../components/Quiz'

const ID = 'schematics'
const SYMBOLS: [SymbolKind, string, string][] = [
  ['resistor', 'Resistor', 'The zigzag suggests a hard path for current. European drawings often use a plain rectangle.'],
  ['battery', 'Battery', 'The long line is + and the short, thick line is −.'],
  ['led', 'LED', 'A diode with arrows leaving it: light coming out. The bar is the cathode, the short leg.'],
  ['switch', 'Switch', 'A gap with a lever. Drawn open unless the notes say otherwise.'],
  ['capacitor', 'Capacitor', 'Two plates that never touch. A curved plate or a + marks one that has a right way round.'],
  ['diode', 'Diode', 'The triangle points the way current can flow. The bar matches the stripe on the part.'],
  ['ground', 'Ground', 'Every ground symbol on the page is the same point, even with no line between them.'],
  ['npn', 'NPN transistor', 'Base on the left, collector at the top. The arrow marks the emitter and points out.'],
]
const NAMES = SYMBOLS.map(s => s[1])
const QUIZ: Question[] = [
  { text: 'Two wires cross on a schematic with no dot. Are they connected?', opts: ['Yes', 'No', 'Only if they are the same colour'], right: 1, why: 'A dot marks a join. Lines that cross without one simply pass over each other.' },
  { text: 'A schematic shows the resistor to the left of the LED. Where must it go on the breadboard?', opts: ['To the left of the LED', 'Anywhere, if the connections match', 'In the same row as the LED'], right: 1, why: 'A schematic shows what connects to what, not where parts sit.' },
  { text: 'You see three separate ground symbols. What do they mean?', opts: ['Three different batteries', 'Three points that are all joined together'], right: 1, why: 'Ground symbols save drawing a long wire. They are all one net.' },
  { text: 'What does the bar on a diode symbol match on the real part?', opts: ['The painted stripe', 'The longer leg', 'The positive side'], right: 0, why: 'Both mark the cathode, where current leaves.' },
]

type Spot = { id: string; x: number; y: number; net: number }
// Net 1 joins the switch, resistor and capacitor. The others are supply, LED and ground.
const SPOTS: Spot[] = [
  { id: 'P', x: 110, y: 50, net: 0 }, { id: 'Q', x: 240, y: 50, net: 1 }, { id: 'R', x: 350, y: 50, net: 1 }, { id: 'S', x: 460, y: 90, net: 1 },
  { id: 'T', x: 350, y: 180, net: 2 }, { id: 'U', x: 460, y: 220, net: 3 }, { id: 'V', x: 240, y: 270, net: 3 },
]

export default function Schematics() {
  const [index, setIndex] = useState(0)
  const [streak, setStreak] = useState(0)
  const [picked, setPicked] = useState<string | null>(null)
  const [net, setNet] = useState<string[]>([])
  const [checked, setChecked] = useState(false)
  const [kind, name, note] = SYMBOLS[index]
  const options = [0, 3, 5].map(step => NAMES[(index + step) % NAMES.length]).sort()
  const same = SPOTS.filter(s => s.net === 1 && s.id !== 'Q').map(s => s.id)
  const right = net.length === same.length && same.every(id => net.includes(id))

  return <Lesson id={ID} goals={2} quiz={QUIZ} lead="A schematic is a map of connections. Learn a handful of symbols and one big idea, and you can build from almost any circuit you find online.">
    <Prose>
      <h2>Symbols stand for parts</h2>
      <p>Each part has a symbol, a label such as <strong>R1</strong> or <strong>D2</strong>, and often a value. The lines between them are wires. Where wires join, there’s a dot.</p>
    </Prose>
    <TryIt lesson={ID} title="Name that symbol" goals={[[`Name all ${SYMBOLS.length} symbols in a row without a mistake.`, streak >= SYMBOLS.length]]}>
      <div className="drill">
        <svg viewBox="0 0 160 120" role="img" aria-label="Mystery schematic symbol"><Sym kind={kind} x={80} y={60} /></svg>
        <div className="stack">
          <strong>What is this? · {streak} in a row</strong>
          <div className="choice-row">
            {options.map(option => <button key={option} type="button" disabled={!!picked} aria-pressed={picked === option} onClick={() => {
              setPicked(option)
              setStreak(option === name ? streak + 1 : 0)
            }}>{option}</button>)}
          </div>
          {picked && <p className={`verdict ${picked === name ? 'good' : 'bad'}`} role="status">{picked === name ? 'Correct.' : `Not this time. It’s the ${name.toLowerCase().replace('led', 'LED').replace('npn', 'NPN')}.`} {note}</p>}
          {picked && <button type="button" className="btn btn-primary" onClick={() => { setPicked(null); setIndex((index + 1) % SYMBOLS.length) }}>Next symbol</button>}
        </div>
      </div>
    </TryIt>
    <Prose>
      <h2>Think in nets, not positions</h2>
      <p>Everything joined by wire, with no part in between, is a single <strong>net</strong>. All of it sits at the same voltage. It doesn’t matter how long the line is or how many corners it turns.</p>
    </Prose>
    <TryIt lesson={ID} first={1} title="Find the whole net" goals={[['Select every other point on the same net as Q, then check.', checked && right]]}>
      <svg className="lab-diagram" viewBox="0 0 580 315" role="group" aria-label="A battery, switch, resistor, LED and capacitor. Q is on the wire after the switch.">
        <Wire d="M70 120V50H130M210 50H460V130M460 210V270H70V200M350 50V70M350 150V190M350 250V270" />
        <Sym kind="battery" x={70} y={160} rot={90} /><Sym kind="switch" x={170} y={50} /><Sym kind="resistor" x={350} y={110} rot={90} />
        <Sym kind="led" x={350} y={222} rot={90} /><Sym kind="capacitor" x={460} y={170} rot={90} />
        <Dot x={350} y={50} /><Dot x={350} y={270} />
        <text x="100" y="165">9 V</text><text x="170" y="82" textAnchor="middle">S1</text><text x="322" y="115" textAnchor="end">R1</text><text x="322" y="228" textAnchor="end">D1</text><text x="492" y="175">C1</text>
        {SPOTS.map(s => {
          const given = s.id === 'Q'
          const on = net.includes(s.id)
          const flip = () => { setChecked(false); setNet(on ? net.filter(x => x !== s.id) : [...net, s.id]) }
          return <g key={s.id} transform={`translate(${s.x} ${s.y})`} className={given ? undefined : 'test-point'} {...(!given && {
            role: 'button', tabIndex: 0, 'aria-pressed': on, 'aria-label': `Point ${s.id}`, onClick: flip,
            onKeyDown: (e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip() } },
          })}>
            <circle r="13" fill={given ? '#0c7a58' : on ? '#0b37c4' : 'white'} stroke={given ? '#0c7a58' : '#0b37c4'} strokeWidth="2.5" />
            <text y="5" textAnchor="middle" style={{ fill: given || on ? 'white' : '#082b9c', fontSize: 13 }}>{s.id}</text>
          </g>
        })}
      </svg>
      <div className="lab-controls"><button type="button" className="btn btn-primary" onClick={() => setChecked(true)}>Check net</button></div>
      {checked && <p className={`verdict ${right ? 'good' : 'bad'}`} role="status">{right ? 'That’s it. Q, R and S are one net, so a single breadboard column could hold all three.'
        : net.some(id => !same.includes(id)) ? 'One of those is on the far side of a part. Trace from Q and stop whenever you reach a symbol.' : 'There’s more to find. Follow every branch of the wire from Q.'}</p>}
    </TryIt>
    <Prose>
      <h2>From schematic to breadboard</h2>
      <ol>
        <li>Pick a net and give it its own breadboard column. Start with power and ground on the long rails.</li>
        <li>Push in each part so its legs land in the columns for its two nets.</li>
        <li>Tick off each connection on the schematic as you make it.</li>
        <li>Before powering up, trace the loop from + back to − and check every polarity.</li>
      </ol>
      <p>Practise in the <Link to="/workbench">workbench</Link>, which checks connections in the same way: any layout is fine if the nets match.</p>
    </Prose>
  </Lesson>
}
