import { useState } from 'react'
import { Link } from 'react-router-dom'
import LessonEnd from '../components/LessonEnd'
import type { Question } from '../components/Quiz'

const LESSON_ID = 'datasheets'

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
              <text x={x} y="132" textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--ink)">{legs[i]}</text>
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
              <text x={x} y="100" textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--ink)">{legs[i]}</text>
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
  const [view, setView] = useState<'top' | 'bottom'>('top')
  const [volts, setVolts] = useState(0.75)
  const cur = HUNTS[hunt]
  const right = picked === cur?.answer
  const finished = hunt >= HUNTS.length

  const pick = (id: string) => {
    if (finished || right) return
    setPicked(id)
  }
  const next = () => {
    setHunt(hunt + 1)
    setPicked(null)
  }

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
  const temp = (volts - 0.5) * 100

  return (
    <div className="page narrow">
      <div className="stack" style={{ gap: 10 }}>
        <Link to="/path" className="eyebrow">Level 6 · Advanced projects</Link>
        <h1>Reading a datasheet</h1>
        <p className="lead">Every part has a datasheet: the maker’s manual, often 20 pages of tables. You rarely need all of it. Learn where the five useful things live and you can use parts nobody has written a tutorial for.</p>
      </div>

      <section className="stack" style={{ fontSize: 17, lineHeight: 1.65 }}>
        <p>Search for the part number plus “datasheet” (for example “TMP36 datasheet”) and open the PDF from the manufacturer. Then look for:</p>
        <ol style={{ margin: 0, paddingLeft: 22 }}>
          <li><strong>Features</strong> on page 1: what the part does, in one list.</li>
          <li><strong>Pin configuration</strong>: which leg is which. Check whether it’s drawn from the top or the bottom.</li>
          <li><strong>Absolute maximum ratings</strong>: the limits beyond which the part may be damaged. Never a target.</li>
          <li><strong>Specifications</strong> (or electrical characteristics): what it does in normal use, with min, typical and max values.</li>
          <li><strong>Typical application</strong>: a ready-made example circuit, often exactly what you need.</li>
        </ol>
      </section>

      <section className="card stack" style={{ gap: 14 }}>
        <h2 style={{ fontSize: 22 }}>Datasheet hunt</h2>
        <p className="muted" style={{ fontSize: 15 }}>Here are the key tables for the TMP36 temperature sensor, simplified. Click the row that answers each question.</p>
        <div className="tip" aria-live="polite" style={{ fontSize: 15.5 }}>
          {finished ? (
            <strong>All five found. That’s most of what you’ll ever need from a datasheet.</strong>
          ) : (
            <>
              <strong>Question {hunt + 1} of {HUNTS.length}:</strong> {cur.q}
              {picked && <div style={{ marginTop: 6 }}>{right ? `Right. ${cur.why}` : 'Not that row. Have another look.'}</div>}
            </>
          )}
        </div>
        {right && !finished && <button type="button" className="btn btn-primary" style={{ alignSelf: 'flex-start' }} onClick={next}>{hunt === HUNTS.length - 1 ? 'Finish' : 'Next question'}</button>}
        <div style={{ background: '#FDFDFB', border: '1px solid var(--line)', borderRadius: 10, padding: 16, boxShadow: '0 1px 3px rgba(0,0,0,.06)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '3px solid #14181F', paddingBottom: 6, marginBottom: 12, gap: 12, flexWrap: 'wrap' }}>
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
      </section>

      <section className="card stack" style={{ gap: 14 }}>
        <h2 style={{ fontSize: 22 }}>Top view or bottom view?</h2>
        <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', alignItems: 'center' }}>
          <Pinout view={view} />
          <div className="stack" style={{ flex: '1 1 260px', gap: 10 }}>
            <div role="group" aria-label="Pinout view" className="segmented small">
              <button type="button" aria-pressed={view === 'top'} onClick={() => setView('top')}>Flat side facing you</button>
              <button type="button" aria-pressed={view === 'bottom'} onClick={() => setView('bottom')}>Bottom view</button>
            </div>
            <p style={{ fontSize: 15.5, lineHeight: 1.6, margin: 0 }}>Same part, same pins, but left and right swap depending on where you look from. Datasheets for sensors in this package usually draw the <strong>bottom view</strong>. Wire it from the wrong picture and +Vs and GND swap: the sensor gets hot and reads nonsense.</p>
          </div>
        </div>
      </section>

      <section className="card stack" style={{ gap: 14 }}>
        <h2 style={{ fontSize: 22 }}>From numbers to code</h2>
        <p style={{ fontSize: 15.5, lineHeight: 1.6, margin: 0 }}>The two specification rows <em>scale factor</em> (10 mV/°C) and <em>output at 25 °C</em> (750 mV) are all you need to write the conversion. 25 °C is 750 mV, so 0 °C is 750 − 25 × 10 = 500 mV. That gives <code className="code-snippet">temp = (volts − 0.5) × 100</code>, exactly what the <Link to="/projects/thermometer">Thermometer</Link> project uses.</p>
        <div className="sensor">
          <label htmlFor="ds-v">Sensor output</label>
          <input id="ds-v" type="range" min={0.1} max={1.75} step={0.01} value={volts} onChange={(e) => setVolts(Number(e.target.value))} aria-valuetext={`${volts.toFixed(2)} volts`} />
          <output htmlFor="ds-v">{volts.toFixed(2)} V → ({volts.toFixed(2)} − 0.5) × 100 = {temp.toFixed(0)} °C</output>
        </div>
      </section>

      <section className="stack" style={{ fontSize: 17, lineHeight: 1.65 }}>
        <h2 style={{ fontSize: 24 }}>Breakout boards</h2>
        <p>Your BME280 is a tiny chip on a purple breakout board. The chip’s datasheet says its supply is 1.71 to 3.6 V, yet the board happily takes 5 V. That’s because the board adds a regulator and level shifters. So read two things: the chip’s datasheet for what it measures and how accurately, and the board seller’s page for how to power and wire it.</p>
      </section>

      <LessonEnd lessonId={LESSON_ID} questions={QUIZ} />
    </div>
  )
}
