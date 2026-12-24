import { useState } from 'react'
import { Link } from 'react-router-dom'
import Lesson from '../components/Lesson'
import { Metrics, Pick, Prose, TryIt } from '../components/LessonKit'
import { WIRE } from '../components/Symbols'
import type { Question } from '../components/Quiz'

const ID = 'relays'
const QUIZ: Question[] = [
  { text: 'Which terminals do you use for a lamp that should be off until the relay switches on?', opts: ['COM and NC', 'COM and NO', 'NO and NC'], right: 1, why: 'Normally open means open when the coil is off. Switching the coil on closes it.' },
  { text: 'Why not connect a bare 5 V relay coil straight to an Arduino pin?', opts: ['It needs about 70 mA and kicks back a voltage spike', 'It’s too quiet', 'Relays only work with AC'], right: 0, why: 'A pin should give 20 mA at most. Use a transistor with a flyback diode, or a relay module that already has both.' },
  { text: 'You want to dim an LED strip with PWM, 490 times a second. What do you use?', opts: ['A relay', 'A MOSFET'], right: 1, why: 'A relay’s metal arm takes milliseconds to move and wears out. A MOSFET has no moving parts.' },
]

export default function Relays() {
  const [coil, setCoil] = useState(false)
  const [contact, setContact] = useState<'no' | 'nc'>('no')
  const lit = contact === 'no' ? coil : !coil
  const [job, setJob] = useState<'heater' | 'dim' | 'motor'>('heater')
  const [pick, setPick] = useState<'none' | 'relay' | 'mosfet'>('none')
  const [solved, setSolved] = useState<string[]>([])
  const right = job === 'heater' ? pick === 'relay' : pick === 'mosfet'
  const choose = (p: 'relay' | 'mosfet') => {
    setPick(p)
    if ((job === 'heater') === (p === 'relay') && !solved.includes(job)) setSolved([...solved, job])
  }
  const armY = coil ? 126 : 66
  return <Lesson id={ID} goals={3} quiz={QUIZ} lead="A relay is a switch worked by an electromagnet. A small current in one circuit opens or closes a much bigger one, and the two never touch.">
    <Prose>
      <h2>Inside the box</h2>
      <p>Current through the <strong>coil</strong> makes it magnetic. It pulls a springy metal arm, and the arm touches a contact with a click. Switch the coil off and the spring pulls the arm back.</p>
      <p>The arm is connected to <strong>COM</strong> (common). It rests on <strong>NC</strong> (normally closed) and moves to <strong>NO</strong> (normally open) when the coil is on.</p>
    </Prose>
    <TryIt lesson={ID} title="Work the contacts" goals={[
      ['Light the lamp by switching the coil on.', contact === 'no' && coil],
      ['Rewire it so that the lamp is on when the coil is off, like an emergency light.', contact === 'nc' && !coil],
    ]}>
      <svg className="lab-diagram" viewBox="0 0 480 230" role="img" aria-label={`Relay coil ${coil ? 'on' : 'off'}. The arm touches ${coil ? 'NO' : 'NC'}. The lamp is wired to ${contact.toUpperCase()} and is ${lit ? 'on' : 'off'}.`}>
        <path d="M30 86H92M30 160H92" stroke={coil ? '#f08a24' : WIRE} strokeWidth="3.5" /><rect x="86" y="78" width="26" height="90" fill="#8f96a8" />
        {Array.from({ length: 8 }, (_, i) => <path key={i} d={`M78 ${88 + i * 10}Q99 ${96 + i * 10} 120 ${86 + i * 10}`} fill="none" stroke={coil ? '#f08a24' : '#c8752d'} strokeWidth="4" />)}
        <text x="98" y="196" textAnchor="middle">Coil {coil ? 'on' : 'off'}</text><text x="26" y="72">5 V</text>
        <path d={`M170 106L262 ${armY + 4}`} stroke="#5b6479" strokeWidth="7" strokeLinecap="round" /><circle cx="170" cy="106" r="7" fill={WIRE} />
        {coil && <path d="M124 122h32" stroke="#0b37c4" strokeWidth="3" strokeDasharray="4 5" />}
        <circle cx="270" cy="62" r="8" fill={coil ? '#fff' : '#ffb02e'} stroke={WIRE} strokeWidth="3" /><circle cx="270" cy="138" r="8" fill={coil ? '#ffb02e' : '#fff'} stroke={WIRE} strokeWidth="3" />
        <text x="282" y="54">NC</text><text x="282" y="162">NO</text><text x="170" y="92" textAnchor="middle">COM</text>
        <path d={contact === 'nc' ? 'M278 62H400V84' : 'M278 138H330V62H400V84'} fill="none" stroke={lit ? '#e5484d' : WIRE} strokeWidth="3.5" />
        <path d="M400 136V208H330M290 208H170V113" fill="none" stroke={lit ? '#e5484d' : WIRE} strokeWidth="3.5" /><rect x="290" y="194" width="40" height="28" rx="4" fill="#2f3555" /><text x="310" y="213" textAnchor="middle" style={{ fill: '#fff', fontSize: 14 }}>12 V</text>
        {lit && <circle cx="400" cy="110" r="42" fill="#ffc94a" opacity=".35" />}<circle cx="400" cy="110" r="25" fill={lit ? '#ffdb70' : '#e4e7ee'} stroke={WIRE} strokeWidth="3" /><path d="M383 93L417 127M417 93L383 127" stroke={WIRE} strokeWidth="2.5" />
      </svg>
      <div className="lab-controls">
        <label className="inline"><input type="checkbox" checked={coil} onChange={e => setCoil(e.target.checked)} />Coil on</label>
        <Pick label="Lamp wired to" value={contact} options={[['no', 'COM and NO'], ['nc', 'COM and NC']] as const} onChange={setContact} />
      </div>
      <Metrics items={[['Arm touches', coil ? 'NO' : 'NC'], ['Lamp', lit ? 'On' : 'Off', lit ? 'good' : undefined], ['Joined to the 5 V side?', 'No']]} />
    </TryIt>
    <Prose>
      <h2>Relay or MOSFET?</h2>
      <p>A <Link to="/theory/mosfets">MOSFET</Link> also switches a big current with a small signal. It’s silent, fast and never wears out, but it shares a ground with your board and only suits DC. A relay is slow and noisy, but it doesn’t care whether its load is AC or DC and it keeps the two circuits apart.</p>
    </Prose>
    <TryIt lesson={ID} title="Choose the switch" first={2} goals={[['Pick the better switch for all three jobs.', solved.length === 3]]}>
      <div className="lab-controls"><Pick label="Job" value={job} options={[['heater', 'A 24 V AC garden valve, twice a day'], ['dim', 'Dim a 12 V LED strip'], ['motor', 'Control the speed of a 6 V motor']] as const} onChange={v => { setJob(v); setPick('none') }} /></div>
      <div className="choice-row"><button type="button" aria-pressed={pick === 'relay'} onClick={() => choose('relay')}>Relay</button><button type="button" aria-pressed={pick === 'mosfet'} onClick={() => choose('mosfet')}>MOSFET</button></div>
      {pick !== 'none' && <p className={`verdict ${right ? 'good' : 'bad'}`} role="status">{right ? job === 'heater' ? 'Yes. The load is AC and it hardly ever switches, so a relay suits it well.' : 'Yes. PWM switches hundreds of times a second, which only a transistor can do.' : job === 'heater' ? 'One MOSFET can’t block AC. It lets half of every swing through.' : 'A relay can’t keep up with PWM. It would buzz and wear out within hours.'}</p>}
      <p className="lab-note">{solved.length} of 3 jobs solved.</p>
    </TryIt>
    <Prose>
      <div className="tip danger">Relay boards are often sold for switching mains. Don’t. Exposed 230 V terminals on a desk can kill you. Use a low-voltage lamp, or a ready-made smart plug.</div>
      <p>Many relay modules are <strong>active LOW</strong>: they switch on when IN is LOW. If yours works backwards, that’s why.</p>
    </Prose>
  </Lesson>
}
