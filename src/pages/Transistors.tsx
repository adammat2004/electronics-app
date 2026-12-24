import { useState } from 'react'
import { Link } from 'react-router-dom'
import Lesson from '../components/Lesson'
import { Activity, Choice, Metrics, Pick, Prose, TryIt } from '../components/LessonKit'
import type { Question } from '../components/Quiz'

const ID = 'transistors'
const BETA = 100 // a typical PN2222 current gain

const QUIZ: Question[] = [
  { text: 'Why not wire a motor straight to an Arduino pin?', opts: ['The pin can only supply about 20 mA', 'Motors need 3.3 V', 'Pins only do digital'], right: 0, why: 'A motor wants hundreds of mA. A transistor lets a tiny pin current switch that big current.' },
  { text: 'Which leg of an NPN transistor does the Arduino pin connect to (through a resistor)?', opts: ['Base', 'Collector', 'Emitter'], right: 0, why: 'A small current into the base lets a big current flow from collector to emitter.' },
  { text: 'With a 100 kΩ base resistor, the motor barely turns. Why?', opts: ['Too little base current to switch fully on', 'The motor is broken', 'The resistor is too small'], right: 0, why: 'With a fixed gain of 100 in our model, 0.04 mA into the base allows around 4 mA of collector current.' },
  { text: 'On an NPN switch, where does the emitter go?', opts: ['GND', '5V', 'The pin'], right: 0, why: 'NPN transistors switch the low side: emitter to GND, load between 5V and the collector.' },
]

const LOADS = {
  led: { name: 'LED + 220 Ω', mA: 14 },
  motor: { name: 'Small DC motor', mA: 200 },
}

function NpnSymbol({ x, y, on }: { x: number; y: number; on: boolean }) {
  return (
    <g stroke="#0F172A" strokeWidth="2" fill="none">
      <circle cx={x} cy={y} r="26" fill={on ? '#E6F2F3' : '#fff'} />
      <line x1={x - 8} y1={y - 14} x2={x - 8} y2={y + 14} strokeWidth="3" />
      <line x1={x - 40} y1={y} x2={x - 8} y2={y} />
      <line x1={x - 8} y1={y - 6} x2={x + 12} y2={y - 22} />
      <line x1={x - 8} y1={y + 6} x2={x + 12} y2={y + 22} />
      <path d={`M${x + 3} ${y + 20} L${x + 12} ${y + 22} L${x + 9} ${y + 13}`} fill="#0F172A" />
    </g>
  )
}

const PLACES = [['none', 'Not connected'], ['pin', 'Pin 9, through a 1 kΩ resistor'], ['load', 'The motor’s − side'], ['gnd', 'GND'], ['5v', '5 V']] as const
type Place = typeof PLACES[number][0]

/** Wire up the three legs and see what the motor does. */
function Legs() {
  const [legs, setLegs] = useState<Record<'base' | 'collector' | 'emitter', Place>>({ base: 'none', collector: 'none', emitter: 'none' })
  const { base, collector, emitter } = legs
  const works = base === 'pin' && collector === 'load' && emitter === 'gnd'
  const pick = (leg: keyof typeof legs, label: string) => <Pick label={label} value={legs[leg]} options={PLACES} onChange={v => setLegs({ ...legs, [leg]: v })} />
  return <TryIt lesson={ID} first={3} title="Wire the three legs" goals={[['Connect the transistor so that pin 9 switches a motor whose + side is on 5 V.', works]]}>
    <div className="lab-controls">{pick('base', 'Base')}{pick('collector', 'Collector')}{pick('emitter', 'Emitter')}</div>
    <p className={`verdict ${works ? 'good' : Object.values(legs).includes('none') ? '' : 'bad'}`} role="status">{works ? 'It switches. The motor’s current goes in at the collector, out of the emitter and down to ground.'
      : Object.values(legs).includes('none') ? 'Choose a place for every leg.'
      : base !== 'pin' ? 'The pin has no control. The base is the leg that takes the small signal.'
      : collector === 'gnd' && emitter === 'load' ? 'That’s upside down. Current flows from collector to emitter, so the emitter is the end that goes to ground.'
      : collector !== 'load' ? 'The motor’s current has no way in. It should flow from the motor into the collector.' : 'Current gets in but can’t get out. The emitter needs a path to ground.'}</p>
  </TryIt>
}

export default function Transistors() {
  const [pinHigh, setPinHigh] = useState(false)
  const [rb, setRb] = useState(1000)
  const [load, setLoad] = useState<keyof typeof LOADS>('motor')
  const ib = pinHigh ? ((5 - 0.7) / rb) * 1000 : 0 // mA
  const need = LOADS[load].mA
  const ic = Math.min(need, ib * BETA)
  const saturated = ib * BETA >= need
  const share = ic / need
  const flowDur = (mA: number) => (mA > 0.001 ? Math.max(0.25, 3 / Math.sqrt(mA)) : 0)
  const x = 230
  const y = 190
  return <Lesson id={ID} goals={4} quiz={QUIZ} lead="A transistor is an electrically controlled switch. A tiny current from a pin into its base lets a much bigger current flow through it, enough for motors, buzzers and strips of LEDs.">
    <Prose>
      <h2>Three legs</h2>
      <p>An <strong>NPN</strong> transistor like the PN2222 has three legs. Current flows in through the <strong>collector</strong> and out of the <strong>emitter</strong>, but only while a small current flows into the <strong>base</strong>. The big current can be about 100 times the base current: that ratio is the transistor’s <strong>gain</strong>.</p>
    </Prose>
    <TryIt lesson={ID} title="Switch a load" goals={[
      ['Run the motor at its full 200 mA.', load === 'motor' && saturated],
      ['Starve it: with the pin still HIGH, let through less than a quarter of that.', load === 'motor' && pinHigh && share < 0.25],
      ['Light the LED fully while taking less than 1 mA from the pin.', load === 'led' && saturated && ib < 1],
    ]}>
      <div className="lab-controls">
        <Choice label="Pin 9" value={pinHigh} options={[[false, 'LOW'], [true, 'HIGH']] as const} onChange={setPinHigh} />
        <Choice label="Base resistor" value={rb} options={[[1000, '1 kΩ'], [10000, '10 kΩ'], [100000, '100 kΩ']] as const} onChange={setRb} />
        <Choice label="Load" value={load} options={[['led', LOADS.led.name], ['motor', LOADS.motor.name]] as const} onChange={setLoad} />
      </div>
      <div className="side-by-side">
        <svg viewBox="0 0 400 330" role="img" aria-label={`NPN switch. Pin is ${pinHigh ? 'HIGH' : 'LOW'}, base current ${ib.toFixed(2)} milliamps, load current ${ic.toFixed(1)} milliamps.`} style={{ width: '100%', maxWidth: 420, height: 'auto' }}>
          <g fontFamily="Figtree Variable, Arial, sans-serif" fontSize="13" fill="#0F172A">
            <text x={x + 12} y="22" fontWeight="700" fill="#D93A30">5 V</text>
            <line x1={x + 12} y1="30" x2={x + 12} y2="60" stroke="#0F172A" strokeWidth="2" />
            <rect x={x - 28} y="60" width="80" height="44" rx="6" fill={load === 'motor' ? '#EEF1F4' : '#FEF3DF'} stroke="#0F172A" strokeWidth="2" />
            <text x={x + 12} y="87" textAnchor="middle" fontWeight="600">{load === 'motor' ? 'M' : 'LED'}</text>
            <line x1={x + 12} y1="104" x2={x + 12} y2={y - 22} stroke="#0F172A" strokeWidth="2" />
            <NpnSymbol x={x} y={y} on={ic > 0.5} />
            <line x1={x + 12} y1={y + 22} x2={x + 12} y2="290" stroke="#0F172A" strokeWidth="2" />
            <line x1={x - 4} y1="290" x2={x + 28} y2="290" stroke="#0F172A" strokeWidth="2.4" />
            <line x1={x + 2} y1="297" x2={x + 22} y2="297" stroke="#0F172A" strokeWidth="2.4" />
            <text x={x + 40} y="296" fill="#2F6FD0" fontWeight="700">GND</text>
            {/* base side */}
            <line x1="40" y1={y} x2="80" y2={y} stroke="#0F172A" strokeWidth="2" />
            <rect x="80" y={y - 10} width="60" height="20" rx="3" fill="#fff" stroke="#0F172A" strokeWidth="2" />
            <text x="110" y={y - 16} textAnchor="middle" fontSize="12">{rb >= 1000 ? `${rb / 1000} kΩ` : `${rb} Ω`}</text>
            <line x1="140" y1={y} x2={x - 40} y2={y} stroke="#0F172A" strokeWidth="2" />
            <rect x="0" y={y - 16} width="40" height="32" rx="6" fill={pinHigh ? '#F5A524' : '#EEF1F4'} stroke="#0F172A" strokeWidth="1.5" />
            <text x="20" y={y + 5} textAnchor="middle" fontWeight="700" fontSize="12">{pinHigh ? 'HIGH' : 'LOW'}</text>
            <text x="20" y={y + 32} textAnchor="middle" fontSize="11" fill="#4A5361">pin 9</text>
            <text x={x - 36} y={y + 44} fontSize="11" fill="#4A5361">base</text>
            <text x={x + 30} y={y - 30} fontSize="11" fill="#4A5361">collector</text>
            <text x={x + 30} y={y + 40} fontSize="11" fill="#4A5361">emitter</text>
            {/* current flow */}
            {ib > 0 && <path className="flow" d={`M40 ${y} H${x - 8}`} stroke="#0b37c4" strokeWidth="4" strokeDasharray="4 14" strokeLinecap="round" fill="none" style={{ animationDuration: `${flowDur(ib)}s` }} />}
            {ic > 0.05 && <path className="flow" d={`M${x + 12} 30 V60 M${x + 12} 104 V${y - 22} L${x + 12} ${y + 22} V290`} stroke="#F5A524" strokeWidth="5" strokeDasharray="4 14" strokeLinecap="round" fill="none" style={{ animationDuration: `${flowDur(ic)}s` }} />}
          </g>
        </svg>
        <Metrics items={[['From the pin (base)', `${ib.toFixed(2)} mA`], [`Through the ${load === 'motor' ? 'motor' : 'LED'}`, `${ic.toFixed(1)} mA`], ['Switched', ib === 0 ? 'Off' : saturated ? 'Fully on' : `${Math.round(share * 100)}% on`, ib === 0 ? undefined : saturated ? 'good' : 'bad']]} />
      </div>
      <p className="verdict" role="status">{ib === 0 ? 'With the pin LOW there’s no base current, so the transistor is off and nothing flows through the load.'
        : saturated ? `About ${ib.toFixed(1)} mA from the pin switches ${ic.toFixed(0)} mA through the ${load === 'motor' ? 'motor' : 'LED'}.`
        : 'There isn’t enough base current to switch the load fully on. A smaller base resistor lets more through.'}</p>
    </TryIt>
    <Activity title="Wire the three legs" first={3} goals={1}><Legs /></Activity>
    <Prose>
      <h2>Choosing the base resistor</h2>
      <p>Our model assumes a current gain of 100. With a 1 kΩ resistor the estimated base current is (5 − 0.7) ÷ 1,000 ≈ 4.3 mA. Real gain varies, especially near saturation. To design a switch, check the datasheet’s saturation test currents, allowable pin current and power dissipation.</p>
      <div className="tip">A real motor also needs a flyback diode across it. <Link to="/theory/motor-power">Powering motors safely</Link> shows why.</div>
      <p>The physical fan project uses a <strong>MOSFET</strong> driver module with flyback protection. Its input voltage controls the switch. The separate supply, driver and wiring must support the motor’s stall current.</p>
      <p>Now build one: <Link to="/projects/fan">Fan controller</Link>, or try the Transistor switch challenge on the <Link to="/workbench">Workbench</Link>.</p>
    </Prose>
  </Lesson>
}
