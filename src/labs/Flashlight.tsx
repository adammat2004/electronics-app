import { Power } from 'lucide-react'
import Lab, { type Experiment } from './Lab'
import { useExperiment } from './useExperiment'
import { flashlight, type LightSettings } from '../sim/flashlight'

const INITIAL: LightSettings = { closed: false, reversed: false, resistance: 1000, parallel: false }

function LightDiagram({ state }: { state: LightSettings }) {
  const { closed, reversed, resistance, parallel } = state
  const { brightness } = flashlight(state)
  const wire = '#343d61'
  const returnPath = 'M95 114V52H182M244 52H357V262H95V173'
  return <svg className="lab-diagram" role="img" aria-label={`3 V flashlight with an ${closed ? 'engaged' : 'open'} switch and ${parallel ? 'two parallel branches' : 'one branch'}. LEDs ${brightness ? 'lit' : 'off'}.`} viewBox="0 0 550 306">
    <defs>
      <radialGradient id="bulb"><stop stopColor="#fff5a8" /><stop offset=".35" stopColor="#ff613b" /><stop offset=".78" stopColor="#ff2626" /><stop offset="1" stopColor="#ae161d" /></radialGradient>
      <radialGradient id="spill"><stop stopColor="#ff7047" stopOpacity=".75" /><stop offset="1" stopColor="#ff7047" stopOpacity="0" /></radialGradient>
    </defs>
    <g stroke={wire} fill="none" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
      <path d={returnPath} />
      {parallel && <path d="M357 52H470V262H357" />}
      <path d="M64 114H126M80 130H110M64 157H126M80 173H110M95 130V157" />
      <path d={closed ? 'M182 52H244' : 'M182 52l55 -30'} />
      <circle cx="182" cy="52" r="5" fill="white" /><circle cx="244" cy="52" r="5" fill="white" />
      {brightness > 0 && <path d={returnPath} className="flow" stroke="#f49719" strokeDasharray="5 13" style={{ animationDuration: '0.6s' }} />}
    </g>
    <text x="69" y="103">+</text><text x="69" y="193">−</text><text x="22" y="149">3 V</text>
    <text x="213" y="82" textAnchor="middle">{closed ? 'Closed' : 'Open'}</text>
    <text x="95" y="289" textAnchor="middle">2 × AA</text>
    {[357, ...(parallel ? [470] : [])].map((x,i) => <g key={x} transform={`translate(${x} 0)`}>
      <circle cy="52" r="4" fill={wire} /><circle cy="262" r="4" fill={wire} />
      <rect x="-12" y="84" width="24" height="56" rx="8" fill="#d9b786" stroke="#af865d" />
      {({ 100: ['#873921','#252438','#873921'], 220: ['#c81928','#c81928','#873921'], 470: ['#f4cb00','#6f339a','#873921'], 1000: ['#873921','#252438','#c81928'] } as Record<number, string[]>)[resistance].map((c,n) => <rect key={n} x="-12" y={92 + n*10} width="24" height="5" fill={c} />)}
      <rect x="-12" y="129" width="24" height="4" fill="#f3d16b" />
      <text x="-22" y="118" textAnchor="end">{resistance} Ω</text>
      <circle cy="201" r="51" fill="url(#spill)" opacity={brightness} />
      <circle cy="201" r="23" fill="#831d2d" stroke="#a5312e" strokeWidth="2" />
      <circle cy="201" r="23" fill="url(#bulb)" opacity={Math.sqrt(brightness)} />
      <ellipse cx="-8" cy="190" rx="7" ry="3" fill="white" opacity=".6" transform="rotate(-32 -8 190)" />
      <text x="-22" y="174">{reversed ? '−' : '+'}</text><text x="-22" y="239">{reversed ? '+' : '−'}</text>
      <text y="289" textAnchor="middle">LED {i + 1}</text>
    </g>)}
  </svg>
}

export default function Flashlight() {
  const [values, change, reset] = useExperiment('flashlight', INITIAL)
  const { closed, reversed, resistance, parallel } = values
  const { branch, total } = flashlight(values)
  const one = !closed ? 'Close the switch first.' : reversed ? 'Turn the LED around so its positive leg faces the resistor.' : parallel ? 'Disconnect the second branch for now.' : null
  const two = !parallel ? 'Add the second branch.' : !branch ? 'Both lights need to be on. Check the switch and polarity.' : null
  const steps: Experiment[] = [
    {
      title: 'Complete the loop',
      body: 'A battery pushes charge around a closed path. An open switch leaves a gap. The resistor limits the flow of charge, called current, through the light-emitting diode (LED).',
      task: 'Close the switch to light one LED. Watch the current meter change.',
      hint: 'Use the switch under the circuit. Current is measured in milliamps (mA).',
      error: one,
      success: 'Current flows from the battery’s positive terminal through the switch, resistor and LED, back to the negative terminal.',
    },
    {
      title: 'Test the direction',
      body: 'An LED conducts in one direction. Normally the long leg (anode) points toward the positive supply and the short leg (cathode) toward the negative side.',
      task: 'Keep the switch closed. In the simulator, reverse the LED so the light goes out.',
      hint: 'Use the polarity control. An open switch would also cut the current, but it would hide what the LED is doing.',
      error: !closed ? 'Leave the switch closed for this test.' : !reversed ? 'Reverse the LED in the simulator.' : null,
      success: 'The reversed diode blocks current in this model. Use forward polarity when you wire the physical LED.',
    },
    {
      title: 'Choose a resistor',
      body: 'The battery supplies 3 V. The lit LED uses about 2 V, leaving 1 V across the resistor. Ohm’s law gives current in amps as voltage divided by resistance. Multiply by 1,000 for mA.',
      task: 'Turn the LED back around. Choose a resistance that gives one light between 4 and 5 mA.',
      hint: 'At 220 Ω, 1 ÷ 220 × 1,000 is about 4.55 mA.',
      error: one ?? (branch < 4 ? 'The current is low. Try a smaller resistance.' : branch > 5 ? 'The current is high. Increase resistance.' : null),
      success: 'A 220 Ω resistor gives about 4.55 mA. A smaller resistor would draw more current from the battery.',
    },
    {
      title: 'Add a second light',
      body: 'In parallel, each branch gets the full battery voltage. Each LED needs its own resistor. The battery current is the sum of the two branch currents.',
      task: 'Connect the second branch. Aim for about 9 mA total, split equally between the lights.',
      hint: 'Keep 220 Ω for each branch. The current through the first LED should stay the same.',
      error: two ?? (Math.abs(total - 9) > .3 ? 'Adjust both resistors to get 4.5 mA per branch.' : null),
      success: 'Both branches carry 4.55 mA. Twice as much current will drain the batteries faster.',
    },
    {
      title: 'Make the batteries last',
      body: 'A brighter flashlight usually draws more current. You can trade a little brightness for longer battery life by increasing the resistance in each branch.',
      task: 'Keep both LEDs on at 2 mA or more each while drawing less than 5 mA in total.',
      hint: 'Try 470 Ω in each branch. Compare the total to the 9 mA you measured before.',
      error: two ?? (total >= 5 ? 'The battery is still delivering too much current.' : branch < 2 ? 'Each light needs a little more current.' : null),
      success: 'At 470 Ω each LED draws about 2.13 mA. That more than halves the previous total current.',
    },
  ]
  return (
    <Lab id="flashlight" steps={steps} reset={reset} hardware={<>
      <p>Use a switched 2 × AA holder, two red LEDs rated for at least 10 mA, two 470 Ω resistors, a breadboard and jumpers. Keep the cells out while wiring.</p>
      <ol>
        <li>Put the switch in series with the holder’s positive lead. Connect the switched side to the positive rail and the negative lead to the negative rail.</li>
        <li>Run a resistor from the positive rail to an empty terminal strip. Connect the LED’s long leg there and its short leg to the negative rail.</li>
        <li>Repeat on a different strip for the second light. Check there is no direct wire between the rails before inserting the cells and switching on.</li>
      </ol>
    </>}>
      <LightDiagram state={values} />
      <div className="lab-controls">
        <button className={`btn ${closed ? 'btn-ghost' : 'btn-primary'}`} onClick={() => change({ closed: !closed })}><Power size={17} />{closed ? 'Open switch' : 'Close switch'}</button>
        <label>LED polarity<select value={reversed ? 'reverse' : 'forward'} onChange={e => change({ reversed: e.target.value === 'reverse' })}>
          <option value="forward">Forward</option><option value="reverse">Reversed</option>
        </select></label>
        <label>Each resistor<select value={resistance} onChange={e => change({ resistance: Number(e.target.value) })}>
          {[100, 220, 470, 1000].map(r => <option value={r} key={r}>{r} Ω</option>)}
        </select></label>
        <label className="inline"><input type="checkbox" checked={parallel} onChange={e => change({ parallel: e.target.checked })} />Second branch</label>
      </div>
      <dl className="lab-metrics" aria-live="polite">
        <div><dt>Per LED</dt><dd>{branch.toFixed(2)} mA</dd></div>
        <div><dt>Total current</dt><dd>{total.toFixed(2)} mA</dd></div>
        <div><dt>Battery power</dt><dd>{(total * 3).toFixed(1)} mW</dd></div>
      </dl>
      <p className="lab-note">This model assumes a steady 3 V supply and a 2 V forward drop. Real readings vary with LED type and battery charge. <a href="https://learn.sparkfun.com/tutorials/resistors/example-applications" target="_blank" rel="noreferrer">Sizing LED resistors</a></p>
    </Lab>
  )
}
