import { useState } from 'react'
import { Link } from 'react-router-dom'
import Lesson from '../components/Lesson'
import { Choice, Prose, Slide, TryIt } from '../components/LessonKit'
import type { Question } from '../components/Quiz'

const ID = 'datasheets'

const QUIZ: Question[] = [
  { text: 'A part’s absolute maximum supply is 7 V. Is it fine to run it at 6.9 V?', opts: ['No: absolute maximum is the edge of damage, not a target', 'Yes, it’s under the limit', 'Only for a short time'], right: 0, why: 'Stay inside the recommended operating conditions (2.7–5.5 V here). Near the absolute maximum, parts wear out or fail.' },
  { text: 'A pinout says “bottom view”. What should you watch for?', opts: ['It’s mirrored compared with looking from the top', 'Nothing: views are all the same', 'The pins are numbered backwards on purpose'], right: 0, why: 'Looking from underneath flips left and right. Mixing up the views is a classic way to wire a sensor backwards.' },
  { text: 'A table has Min, Typ and Max columns. Which should you design around?', opts: ['Min and Max: the worst cases', 'Typ only', 'Whichever is largest'], right: 0, why: '“Typical” is what most parts do. Your circuit should still work if your part lands at the min or the max.' },
  { text: 'The TMP36 outputs 0.95 V. What temperature is that?', opts: ['45 °C', '95 °C', '9.5 °C'], right: 0, why: '(0.95 − 0.5) × 100 = 45 °C. The 0.5 V offset and 10 mV/°C both come from the datasheet.' },
]

interface Row { id: string; param: string; min?: string; typ?: string; max?: string; unit: string; note?: string; section: 'abs' | 'op' }
const ROWS: Row[] = [
  { id: 'abs-supply', section: 'abs', param: 'Supply voltage', max: '7', unit: 'V' },
  { id: 'abs-temp', section: 'abs', param: 'Storage temperature', min: '−65', max: '160', unit: '°C' },
  { id: 'supply', section: 'op', param: 'Supply voltage (+Vs)', min: '2.7', max: '5.5', unit: 'V' },
  { id: 'current', section: 'op', param: 'Supply current', max: '50', unit: 'µA', note: 'At +Vs = 5 V' },
  { id: 'range', section: 'op', param: 'Specified temperature range', min: '−40', max: '125', unit: '°C' },
  { id: 'accuracy', section: 'op', param: 'Accuracy', typ: '±1', max: '±2', unit: '°C', note: 'From −40 to 125 °C' },
  { id: 'scale', section: 'op', param: 'Scale factor', typ: '10', unit: 'mV/°C' },
  { id: 'offset', section: 'op', param: 'Output at 25 °C', typ: '750', unit: 'mV' },
]

interface Hunt { q: string; answer: string; why: string }
const HUNTS: Hunt[] = [
  { q: 'Can you power it from the Arduino’s 5V pin?', answer: 'supply', why: 'Yes. The recommended supply is 2.7 to 5.5 V, so both 3.3 V and 5 V are fine.' },
  { q: 'How much does the output voltage change per degree?', answer: 'scale', why: '10 mV for every degree Celsius. That’s the number your code divides by.' },
  { q: 'Will it work in a freezer at −20 °C?', answer: 'range', why: 'Yes. It’s specified from −40 to 125 °C.' },
  { q: 'Your reading is 1.5 °C off. Is the sensor faulty?', answer: 'accuracy', why: 'No. It’s only promised to be within ±2 °C. Datasheets tell you how good a part is, not just what it does.' },
  { q: 'How much current will it take from a battery?', answer: 'current', why: 'Under 50 µA (0.05 mA). Tiny: an LED uses hundreds of times more.' },
]

function Pinout({ view }: { view: 'top' | 'bottom' }) {
  const legs = view === 'bottom' ? ['3 GND', '2 Vout', '1 +Vs'] : ['1 +Vs', '2 Vout', '3 GND']
  return (
    <svg viewBox="0 0 220 150" role="img" aria-label={`TMP36 pinout, ${view === 'bottom' ? 'bottom view: from left to right GND, Vout, +Vs' : 'flat side facing you: from left to right +Vs, Vout, GND'}.`} style={{ width: 220, height: 'auto' }}>
      {view === 'top' ? (
        <>
          <path d="M60 20 H160 V70 H60 Z" fill="#3A3D45" />
          <path d="M60 20 Q110 -8 160 20" fill="#3A3D45" />
          <text x="110" y="50" textAnchor="middle" fontSize="11" fontWeight="700" fill="#fff">TMP36</text>
          {[80, 110, 140].map((x, i) => (
            <g key={x}>
              <rect x={x - 2.5} y="70" width="5" height="44" fill="#A9AEB5" />
              <text x={110 + (x - 110) * 1.7} y="130" textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--ink)">{legs[i]}</text>
            </g>
          ))}
          <text x="110" y="146" textAnchor="middle" fontSize="10" fill="#7A8592">flat side facing you</text>
        </>
      ) : (
        <>
          <path d="M60 70 A50 50 0 0 1 160 70 Z" fill="#3A3D45" />
          {[80, 110, 140].map((x, i) => (
            <g key={x}>
              <circle cx={x} cy="58" r="5" fill="#A9AEB5" />
              <path d={`M${x} 74L${110 + (x - 110) * 1.8} 88`} stroke="#7A8592" />
              <text x={110 + (x - 110) * 1.8} y="102" textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--ink)">{legs[i]}</text>
            </g>
          ))}
          <text x="110" y="130" textAnchor="middle" fontSize="10" fill="#7A8592">bottom view: looking at the legs</text>
        </>
      )}
    </svg>
  )
}

export default function Datasheets() {
  const [hunt, setHunt] = useState(0)
  const [picked, setPicked] = useState<string | null>(null)
  const [leg, setLeg] = useState<'left' | 'middle' | 'right' | null>(null)
  const [volts, setVolts] = useState(0.75)
  const cur = HUNTS[hunt]
  const right = picked === cur?.answer
  const finished = hunt >= HUNTS.length
  const temp = Math.round((volts - 0.5) * 100)
  const pick = (id: string) => { if (!finished && !right) setPicked(id) }

  const row = (r: Row) => {
    const isPicked = picked === r.id
    const state = isPicked ? (right ? 'right' : 'wrong') : undefined
    return (
      <tr key={r.id}>
        <th scope="row" style={{ padding: 0 }}>
          <button type="button" onClick={() => pick(r.id)} aria-pressed={isPicked} disabled={finished}
            style={{ width: '100%', textAlign: 'left', border: 0, padding: '9px 12px', font: 'inherit', fontWeight: 500, cursor: finished ? 'default' : 'pointer', background: state === 'right' ? '#DFF3E6' : state === 'wrong' ? '#FCE3E2' : 'transparent', color: 'var(--ink)', minHeight: 40 }}>
            {r.param}
          </button>
        </th>
        <td>{r.min ?? ''}</td>
        <td>{r.typ ?? ''}</td>
        <td>{r.max ?? ''}</td>
        <td>{r.unit}</td>
        <td className="muted" style={{ fontSize: 13 }}>{r.note ?? ''}</td>
      </tr>
    )
  }

  const head = (
    <thead>
      <tr><th scope="col" style={{ textAlign: 'left' }}>Parameter</th><th scope="col">Min</th><th scope="col">Typ</th><th scope="col">Max</th><th scope="col">Unit</th><th scope="col">Conditions</th></tr>
    </thead>
  )

  return <Lesson id={ID} goals={4} quiz={QUIZ} lead="Every part has a datasheet: the maker’s manual, often 20 pages of tables. You rarely need all of it. Learn where the five useful things live and you can use parts nobody has written a tutorial for.">
    <Prose>
      <h2>Five places to look</h2>
      <p>Search for the part number plus “datasheet” (for example “TMP36 datasheet”) and open the PDF from the manufacturer. Then look for:</p>
      <ol>
        <li><strong>Features</strong> on page 1: what the part does, in one list.</li>
        <li><strong>Pin configuration</strong>: which leg is which. Check whether it’s drawn from the top or the bottom.</li>
        <li><strong>Absolute maximum ratings</strong>: the limits beyond which the part may be damaged. Never a target.</li>
        <li><strong>Specifications</strong> (or electrical characteristics): what it does in normal use, with min, typical and max values.</li>
        <li><strong>Typical application</strong>: a ready-made example circuit, often exactly what you need.</li>
      </ol>
    </Prose>
    <TryIt lesson={ID} title="Datasheet hunt" goals={[[`Click the row that answers each of the ${HUNTS.length} questions.`, finished]]}>
      <p>Here are the key tables for the TMP36 temperature sensor, simplified.</p>
      <div className={`verdict ${finished || right ? 'good' : picked ? 'bad' : ''}`} role="status">
        {finished ? <strong>All {HUNTS.length} found. That’s most of what you’ll ever need from a datasheet.</strong> : <>
          <strong>Question {hunt + 1} of {HUNTS.length}:</strong> {cur.q}
          {picked && <div style={{ marginTop: 6 }}>{right ? `Right. ${cur.why}` : 'Not that row. Have another look.'}</div>}
        </>}
      </div>
      {right && !finished && <button type="button" className="btn btn-primary" style={{ alignSelf: 'flex-start' }} onClick={() => { setHunt(hunt + 1); setPicked(null) }}>{hunt === HUNTS.length - 1 ? 'Finish' : 'Next question'}</button>}
      <div style={{ background: '#FDFDFB', border: '1px solid var(--line)', borderRadius: 5, padding: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '3px solid #0F172A', paddingBottom: 6, marginBottom: 12, gap: 12, flexWrap: 'wrap' }}>
          <strong style={{ fontSize: 18 }}>TMP36</strong>
          <span className="muted" style={{ fontSize: 14 }}>Low-voltage analog temperature sensor</span>
        </div>
        <h3 style={{ fontSize: 14, textTransform: 'uppercase', letterSpacing: '.04em', margin: '4px 0 6px' }}>Absolute maximum ratings</h3>
        <div style={{ overflowX: 'auto' }}>
          <table className="compare sheet">{head}<tbody>{ROWS.filter((r) => r.section === 'abs').map(row)}</tbody></table>
        </div>
        <p className="muted" style={{ fontSize: 13, margin: '6px 0 14px' }}>Stresses above these ratings may cause permanent damage. Operation at these limits is not implied.</p>
        <h3 style={{ fontSize: 14, textTransform: 'uppercase', letterSpacing: '.04em', margin: '4px 0 6px' }}>Specifications (+Vs = 2.7 V to 5.5 V)</h3>
        <div style={{ overflowX: 'auto' }}>
          <table className="compare sheet">{head}<tbody>{ROWS.filter((r) => r.section === 'op').map(row)}</tbody></table>
        </div>
      </div>
    </TryIt>
    <Prose>
      <h2>Top view or bottom view?</h2>
      <p>Datasheets for sensors in this package usually draw the <strong>bottom view</strong>: what you’d see looking at the ends of the legs. Turn the part over in your hand and left and right swap.</p>
    </Prose>
    <TryIt lesson={ID} first={1} title="Find the power leg" goals={[['You’re holding the sensor with its flat side facing you and its legs down. Choose the leg that goes to 5 V.', leg === 'left']]}>
      <div className="side-by-side">
        <div style={{ display: 'grid', placeItems: 'center' }}><Pinout view={leg === 'left' ? 'top' : 'bottom'} /></div>
        <Choice label="Which leg is +Vs?" value={leg} options={[['left', 'Left'], ['middle', 'Middle'], ['right', 'Right']] as const} onChange={setLeg} />
      </div>
      {leg && <p className={`verdict ${leg === 'left' ? 'good' : 'bad'}`} role="status">{leg === 'left' ? 'Yes. From the front, pin 1 is on the left. The drawing now shows your view.'
        : leg === 'right' ? 'That matches the drawing, but the drawing is from underneath. From the front, that leg is GND. Swapping +Vs and GND makes the sensor hot and its readings nonsense.' : 'The middle leg is Vout from either side.'}</p>}
    </TryIt>
    <Prose>
      <h2>From numbers to code</h2>
      <p>The two specification rows <em>scale factor</em> (10 mV/°C) and <em>output at 25 °C</em> (750 mV) are all you need to write the conversion. 25 °C is 750 mV, so 0 °C is 750 − 25 × 10 = 500 mV. That gives <code className="code-inline">temp = (volts − 0.5) × 100</code>, exactly what the <Link to="/projects/thermometer">Thermometer</Link> project uses.</p>
    </Prose>
    <TryIt lesson={ID} first={2} title="Predict the output" goals={[
      ['The sensor is held in a warm hand at 37 °C. Set the voltage it gives.', temp === 37],
      ['It goes in a freezer at −18 °C. Set the voltage again.', temp === -18],
    ]}>
      <div className="lab-controls"><Slide label="Sensor output" value={volts} min={0.1} max={1.75} step={0.01} text={`${volts.toFixed(2)} V`} onChange={setVolts} /></div>
      <div className="formula" role="status">({volts.toFixed(2)} − 0.5) × 100 = {temp} °C</div>
    </TryIt>
    <Prose>
      <h2>Breakout boards</h2>
      <p>The BME280 chip uses a 1.71–3.6 V supply. Some breakout boards add a regulator and level shifting for a 5 V bus. Others need 3.3 V throughout. Check the exact board’s power and signal ratings before wiring. A regulator alone does nothing to protect the data lines.</p>
    </Prose>
  </Lesson>
}
