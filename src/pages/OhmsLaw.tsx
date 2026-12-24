import { useState } from 'react'
import { Link } from 'react-router-dom'
import Lesson from '../components/Lesson'
import { Choice, Metrics, Prose, Slide, TryIt } from '../components/LessonKit'
import { ohmsOptions } from '../content/format'
import type { Question } from '../components/Quiz'

const ID = 'ohms-law'

const QUIZ: Question[] = [
  { text: 'If you double the voltage and keep the resistance the same, the current...', opts: ['Halves', 'Doubles', 'Stays the same'], right: 1, why: 'I = V ÷ R, so twice the V gives twice the I.' },
  { text: 'Which resistor lets the MOST current through at 5 V?', opts: ['100 Ω', '220 Ω', '1000 Ω'], right: 0, why: 'Less resistance means more current.' },
  { text: '9 V across a 450 Ω resistor gives a current of...', opts: ['2 mA', '20 mA', '200 mA'], right: 1, why: '9 ÷ 450 = 0.02 A, which is 20 mA.' },
]

function currentMilliamps(volts: number, ohms: number) {
  return (volts / ohms) * 1000
}

const VALUES = ohmsOptions([100, 220, 330, 470, 1000])
const LEDS = [
  { name: 'Red LED on a 5 V pin', supply: 5, drop: 2, best: 220 },
  { name: 'Blue LED on a 5 V pin', supply: 5, drop: 3, best: 100 },
  { name: 'Red LED on a 9 V battery', supply: 9, drop: 2, best: 470 },
]
const LIMIT = 20

export default function OhmsLaw() {
  const [v, setV] = useState(5)
  const [r, setR] = useState(220)
  const [picks, setPicks] = useState<Record<number, number>>({})
  const mA = currentMilliamps(v, r)
  const high = mA > LIMIT
  return <Lesson id={ID} goals={3} quiz={QUIZ} lead="One simple rule connects voltage, current and resistance. It is how you work out which resistor keeps an LED from burning out.">
    <Prose>
      <h2>Think of water in a pipe</h2>
      <p><strong>Voltage (V)</strong> is the pressure pushing the water. <strong>Current (I)</strong> is how much water flows each second. <strong>Resistance (R)</strong> is how narrow the pipe is. More pressure means more flow; a narrower pipe means less.</p>
      <div className="formula">V = I × R<br />I = V ÷ R<br />R = V ÷ I</div>
      <p>The formulas use amps. There are 1000 milliamps (mA) in an amp, so 10 mA is 0.01 A.</p>
    </Prose>
    <TryIt lesson={ID} title="Change the circuit" goals={[
      ['Get exactly 10 mA flowing. Work out the resistance first, then test it.', Math.abs(mA - 10) < 0.05],
      ['Turn the voltage up to 12 V, and keep the current at 20 mA or less.', v === 12 && !high],
    ]}>
      <p>A battery and one resistor, nothing else.</p>
      <div className="lab-controls">
        <Slide label="Voltage" value={v} min={0} max={12} step={0.5} unit="V" onChange={setV} />
        <Slide label="Resistance" value={r} min={100} max={1000} step={10} unit="Ω" onChange={setR} />
      </div>
      <div className="bar" style={{ height: 14 }}><span style={{ width: `${Math.min(100, (mA / 60) * 100)}%`, background: high ? 'var(--bad)' : undefined }} /></div>
      <Metrics items={[['Voltage', `${v.toFixed(1)} V`], ['Resistance', `${r} Ω`], ['Current', `${mA.toFixed(1)} mA`, high ? 'bad' : 'good']]} />
      <p className={`verdict ${high ? 'bad' : ''}`}>{v === 0 ? 'No voltage, no push: nothing flows.' : high ? 'More than 20 mA is too much for an ordinary LED. Try more resistance.' : 'At 20 mA or less, an ordinary LED would be safe in this loop.'}</p>
    </TryIt>
    <Prose>
      <h2>Why your LED needs a resistor</h2>
      <p>An LED takes a fixed bite out of the voltage, called its <strong>forward drop</strong>: about 2 V for red and 3 V for blue. The resistor gets whatever is left, and that decides the current.</p>
      <div className="formula">R = (5 V − 2 V) ÷ 0.02 A = 150 Ω</div>
      <p>So 150 Ω is the smallest resistor that keeps a red LED on a 5 V pin at 20 mA. Shops sell fixed values, so you pick the next one up: 220 Ω, which gives about 14 mA.</p>
    </Prose>
    <TryIt lesson={ID} first={2} title="Choose the resistor" goals={[['Find the resistor that makes each LED as bright as possible at 20 mA or less.', LEDS.every((l, i) => picks[i] === l.best)]]}>
      {LEDS.map((led, i) => {
        const ohms = picks[i]
        const current = ohms ? currentMilliamps(led.supply - led.drop, ohms) : 0
        const right = ohms === led.best
        return <div className="stacked" key={led.name}>
          <Choice label={`${led.name} (${led.drop} V drop)`} value={ohms ?? null} options={VALUES} onChange={value => setPicks({ ...picks, [i]: value })} />
          {ohms && <p className={`verdict ${right ? 'good' : 'bad'}`} role="status">{led.supply - led.drop} V ÷ {ohms} Ω = {current.toFixed(1)} mA. {right ? 'Bright and safe.' : current > LIMIT ? 'That’s too much for the LED.' : 'Safe, but a smaller resistor would be brighter.'}</p>}
        </div>
      })}
    </TryIt>
    <Prose>
      <p>Check the current ratings for your own LED and board before you build. Then use the rule for real in <Link to="/projects/blink-led">Blink an LED</Link>.</p>
    </Prose>
  </Lesson>
}
