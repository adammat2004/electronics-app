import { useState } from 'react'
import { POINTS, benchLight, readMeter, type BenchState, type Fault, type MeterMode, type Point } from '../sim/bench'
import { Pick } from './LessonKit'
import { Sym, Wire } from './Symbols'

const AT: Record<Point, [number, number]> = { A: [110, 62], B: [250, 62], C: [355, 62], D: [530, 62], E: [330, 262] }
const MODES: [MeterMode, string, string][] = [['volts', 'V', 'DC volts'], ['ohms', 'Ω', 'Resistance and continuity'], ['amps', 'mA', 'Milliamps']]
const points = POINTS.map(x => [x, `Point ${x}`] as const)

/** A one-loop LED circuit with five test points and a multimeter. */
export default function MeterBench({ fault = 'none', state, change }: { fault?: Fault; state: BenchState; change: (patch: Partial<BenchState>) => void }) {
  const [next, setNext] = useState<'red' | 'black'>('red')
  const reading = readMeter(fault, state)
  const light = benchLight(fault, state)
  const mA = light * 14
  const place = (point: Point) => {
    change({ [next]: point })
    setNext(next === 'red' ? 'black' : 'red')
  }
  const probe = (color: 'red' | 'black') => {
    const [x, y] = AT[state[color]]
    const both = state.red === state.black
    const dx = both ? color === 'red' ? -8 : 8 : 0
    return <g transform={`translate(${x + dx} ${y})`} style={{ pointerEvents: 'none' }}>
      <path d="M0 0L11 27" stroke="#aeb3c2" strokeWidth="4" strokeLinecap="round" />
      <path d="M11 27L25 60" stroke={color === 'red' ? '#d62839' : '#20222f'} strokeWidth="12" strokeLinecap="round" />
    </g>
  }
  return <div className="meter-bench">
    <svg className="lab-diagram" viewBox="0 0 640 335" role="group" aria-label={`Battery, switch, joint, 470 ohm resistor and LED in one loop. The battery is ${state.power ? 'connected' : 'disconnected'}, the switch is ${state.closed ? 'closed' : 'open'} and the LED is ${light > .8 ? 'bright' : light > .02 ? 'dim' : 'off'}. Red probe on ${state.red}, black probe on ${state.black}.`}>
      <Wire mA={mA} d="M110 122V62H143" />
      <Wire mA={mA} d="M217 62H400" />
      <Wire mA={mA} d="M480 62H560V122M560 202V262H110V202" />
      <Sym kind="battery" x={110} y={162} rot={90} color={state.power ? undefined : '#b6bacb'} />
      <Wire d="M143 62H163M197 62H217" />
      <path d={state.closed ? 'M163 62H197' : 'M163 60L193 36'} stroke="#343d61" strokeWidth="4" strokeLinecap="round" />
      <circle cx="163" cy="62" r="4" fill="white" stroke="#343d61" strokeWidth="2.5" /><circle cx="197" cy="62" r="4" fill="white" stroke="#343d61" strokeWidth="2.5" />
      <ellipse cx="303" cy="62" rx="11" ry="8" fill="#a9afbf" stroke="#7c8397" />
      <Sym kind="resistor" x={440} y={62} />
      {light > .02 && <circle cx="560" cy="162" r={34 + light * 14} fill="#ff4b3b" opacity={.12 + light * .3} />}
      <Wire d="M560 122V142M560 182V202" />
      <circle cx="560" cy="162" r="20" fill={light > .02 ? '#ff4b3b' : '#7b2430'} fillOpacity={light > .02 ? .45 + light * .55 : 1} stroke="#5a1a24" strokeWidth="2.5" />
      <text x="82" y="140" textAnchor="end">+</text><text x="82" y="196" textAnchor="end">−</text>
      <text x="86" y="168" textAnchor="end">{state.power ? '9 V' : 'Off'}</text>
      <text x="180" y="96" textAnchor="middle">Switch</text><text x="303" y="96" textAnchor="middle">Joint</text>
      <text x="440" y="98" textAnchor="middle">Resistor</text><text x="592" y="167">LED</text>
      {probe('black')}{probe('red')}
      {POINTS.map(point => {
        const [x, y] = AT[point]
        const color = state.red === point ? '#d62839' : state.black === point ? '#20222f' : '#0b37c4'
        return <g key={point} className="test-point" role="button" tabIndex={0} transform={`translate(${x} ${y})`} aria-label={`Put the ${next} probe on point ${point}`}
          onClick={() => place(point)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); place(point) } }}>
          <circle r="26" fill="transparent" stroke="none" />
          <circle r="8" fill={color} stroke="white" strokeWidth="2.5" />
          <text y="-17" textAnchor="middle">{point}</text>
        </g>
      })}
    </svg>
    <div className="lab-controls">
      <button type="button" className="btn btn-ghost" onClick={() => change({ closed: !state.closed })}>{state.closed ? 'Open switch' : 'Close switch'}</button>
      <button type="button" className="btn btn-ghost" onClick={() => change({ power: !state.power })}>{state.power ? 'Disconnect battery' : 'Connect battery'}</button>
    </div>
    <div className="meter-tool" role="group" aria-label="Multimeter">
      <div className={`meter-lcd${reading.bad ? ' bad' : ''}`} aria-live="polite"><small>{MODES.find(m => m[0] === state.mode)![2]}</small><span className="meter-value">{reading.text}</span></div>
      <div className="meter-side">
        <div className="meter-modes" role="group" aria-label="Meter dial">
          {MODES.map(([mode, text, name]) => <button key={mode} type="button" aria-label={name} aria-pressed={state.mode === mode} onClick={() => change({ mode })}>{text}</button>)}
        </div>
        <div className="lab-controls">
          <Pick label="Red probe" value={state.red} options={points} onChange={red => change({ red })} />
          <Pick label="Black probe" value={state.black} options={points} onChange={black => change({ black })} />
        </div>
      </div>
    </div>
    <p className={`verdict meter-note${reading.bad ? ' bad' : ''}`}>{reading.note ?? `Tap a point to place the ${next} probe there, or use the menus.`}</p>
  </div>
}
