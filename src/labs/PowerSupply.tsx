import Lab, { type Experiment } from './Lab'
import { useExperiment } from './useExperiment'
import Scope from '../components/Scope'
import { Metrics, Pick } from '../components/LessonKit'
import { supply, type SupplySettings } from '../sim/supply'

const INITIAL: SupplySettings = { rectifier: 'none', capacitance: 0, regulator: 'none', load: 100 }

function Blocks({ s, chip }: { s: SupplySettings; chip: number }) {
  const blocks: [string, string, boolean][] = [
    ['Adapter', '9 V AC', true],
    ['Rectifier', s.rectifier === 'none' ? 'Empty' : s.rectifier === 'half' ? '1 diode' : 'Bridge', s.rectifier !== 'none'],
    ['Capacitor', s.capacitance ? `${s.capacitance} µF` : 'Empty', s.capacitance > 0],
    ['Regulator', s.regulator === 'none' ? 'Empty' : s.regulator === 'linear' ? '7805' : 'Buck', s.regulator !== 'none'],
    ['Load', `${s.load} mA`, true],
  ]
  return <svg className="lab-diagram" viewBox="0 0 640 116" role="img" aria-label={blocks.map(([a, b]) => `${a}: ${b}`).join(', ')}>
    <path d="M30 52H610" stroke="#343d61" strokeWidth="3" />
    {blocks.map(([name, value, on], i) => <g key={name} transform={`translate(${12 + i * 126} 18)`}>
      <rect width="112" height="68" rx="10" fill={!on ? '#fff' : name === 'Regulator' && chip > 125 ? '#fbdcd5' : '#e8eefd'} stroke={on ? '#0b37c4' : '#9aa1b8'} strokeWidth="2" strokeDasharray={on ? undefined : '5 4'} />
      <text x="56" y="28" textAnchor="middle" style={{ fontSize: 13, fontWeight: 500 }}>{name}</text><text x="56" y="50" textAnchor="middle">{value}</text>
    </g>)}
    {s.regulator !== 'none' && <text x="446" y="106" textAnchor="middle" style={{ fill: chip > 125 ? '#b42318' : undefined }}>{chip.toFixed(0)} °C</text>}
  </svg>
}

export default function PowerSupply() {
  const [s, change, reset] = useExperiment('power-supply', INITIAL)
  const m = supply(s)
  const regulated = s.regulator !== 'none'
  const steady = m.out.min >= 4.95 && m.out.max <= 5.05
  const steps: Experiment[] = [
    {
      title: 'Block the negative half',
      body: 'A sealed adapter gives 9 V AC. The pale blue trace on the scope swings from +12.7 V to −12.7 V, 50 times a second. A diode only conducts one way.',
      task: 'Fit a single diode as the rectifier. Look at the gaps it leaves in the green output.',
      hint: 'Use the Rectifier menu. The output should never go below zero.',
      error: s.rectifier === 'none' ? 'The output still goes negative. Fit a diode.' : s.rectifier === 'bridge' ? 'That’s the next step. Try the single diode first.' : null,
      success: 'The negative half is gone, but so is half of the energy. The output sits at zero for 10 ms at a time.',
    },
    {
      title: 'Use both halves',
      body: 'Four diodes in a bridge steer current so it always leaves by the same terminal. Two diodes conduct at once, so the peak falls by two diode drops, about 1.4 V.',
      task: 'Fit the bridge rectifier and compare the gaps.',
      hint: 'Choose Bridge in the Rectifier menu.',
      error: s.rectifier !== 'bridge' ? 'Switch to the bridge rectifier.' : null,
      success: 'The humps now arrive 100 times a second. Shorter gaps are easier to fill.',
    },
    {
      title: 'Fill the gaps',
      body: 'A large capacitor charges at each peak and feeds the load in between. The up-and-down that’s left is called ripple. A bigger capacitor means less of it.',
      task: 'With a 100 mA load, get the ripple below 1 V using the smallest capacitor that works.',
      hint: 'Estimate it: ripple ≈ I ÷ (2 × 50 × C). For 1 V at 0.1 A, C is about 1000 µF.',
      error: s.rectifier !== 'bridge' ? 'Keep the bridge rectifier fitted.' : s.load !== 100 ? 'Set the load to 100 mA.' : regulated ? 'Leave the regulator out while you measure the ripple.' : m.ripple >= 1 ? `The ripple is ${m.ripple.toFixed(1)} V. Use more capacitance.` : s.capacitance > 1000 ? 'That works, but a smaller one would too.' : null,
      success: '1000 µF leaves about 0.8 V of ripple. On a real build, choose one rated for 25 V and check its stripe goes to −.',
    },
    {
      title: 'Regulate it',
      body: 'A 7805 linear regulator holds 5 V as long as its input never dips below about 7 V. Anything above 5 V becomes heat.',
      task: 'Fit the 7805 and get a flat 5 V at 100 mA.',
      hint: 'The lowest point of the raw supply matters, not the average. It must stay above 7 V.',
      error: s.regulator !== 'linear' ? 'Fit the linear 7805.' : s.load !== 100 ? 'Set the load to 100 mA.' : !steady ? 'The output dips when the capacitor runs low. Check the rectifier and capacitor.' : null,
      success: 'A flat 5 V. The regulator removed the ripple and reaches about 54 °C: warm, but fine.',
    },
    {
      title: 'Power something bigger',
      body: 'A small robot needs 500 mA. The load drains the capacitor faster, and the 7805 now has to burn over 2 W. Something has to change.',
      task: 'Deliver a steady 5 V at 500 mA with the regulator below 60 °C.',
      hint: 'A buck converter takes less current from the capacitor and wastes about a tenth of the power.',
      error: s.load !== 500 ? 'Set the load to 500 mA.' : !regulated ? 'The load needs a regulator.' : !steady ? 'The output isn’t steady. The raw supply dips too low between peaks.' : m.chip >= 60 ? `The regulator would reach ${m.chip.toFixed(0)} °C. Try the other type.` : null,
      success: 'The buck converter stays below 40 °C while doing five times the work. That’s why phone and laptop chargers all switch.',
    },
  ]
  return <Lab id="power-supply" steps={steps} reset={reset} hardware={<>
    <p><strong>Use a sealed, certified 9 V AC plug-in adapter rated for 1 A or more.</strong> Never build or open the mains side. If you can’t find an AC adapter, start at step 3 below with a 9 V or 12 V DC one.</p>
    <ol>
      <li>Parts: four 1N4007 diodes, a 1000 µF 25 V capacitor, an L7805 regulator, 330 nF and 100 nF capacitors, and a 470 Ω resistor with an LED as a small load.</li>
      <li>Build the bridge: the two AC wires go to the two mixed corners. The corner where both stripes meet is +, and the corner with no stripes is −.</li>
      <li>Put the 1000 µF capacitor across + and −, with its stripe to −. Check it twice. Backwards, it can burst.</li>
      <li>7805, facing the label: left is input, middle is ground, right is output. Fit 330 nF from input to ground and 100 nF from output to ground, close to the pins.</li>
      <li>Connect power without the load and measure 5 V before you attach anything. Keep the load under 100 mA on a breadboard, and unplug and wait a minute before you change the wiring.</li>
    </ol>
    <p><a href="https://www.ti.com/document-viewer/lm7800/datasheet" target="_blank" rel="noreferrer">7805 datasheet</a></p>
  </>}>
    <Blocks s={s} chip={m.chip} />
    <Scope min={-15} max={15} seconds={.04} label={`Oscilloscope. AC input, raw supply from ${m.raw.min.toFixed(1)} to ${m.raw.max.toFixed(1)} volts, output from ${m.out.min.toFixed(1)} to ${m.out.max.toFixed(1)} volts.`} traces={[
      { label: 'AC in', color: '#9fb4e8', points: m.samples.map(p => ({ t: p.t, v: p.ac })) },
      ...(regulated ? [{ label: 'Raw', color: '#fbbe68', points: m.samples.map(p => ({ t: p.t, v: p.raw })) }] : []),
      { label: 'Output', color: '#50efc7', points: m.samples.map(p => ({ t: p.t, v: p.out })) },
    ]} />
    <div className="lab-controls">
      <Pick label="Rectifier" value={s.rectifier} options={[['none', 'None'], ['half', 'One diode'], ['bridge', 'Bridge']] as const} onChange={rectifier => change(rectifier === 'none' ? { rectifier, capacitance: 0, regulator: 'none' } : { rectifier })} />
      <label>Capacitor<select value={s.capacitance} disabled={s.rectifier === 'none'} onChange={e => change({ capacitance: Number(e.target.value) })}>
        {[0, 100, 470, 1000, 2200, 4700].map(c => <option key={c} value={c}>{c ? `${c} µF` : 'None'}</option>)}
      </select></label>
      <label>Regulator<select value={s.regulator} disabled={s.rectifier === 'none'} onChange={e => change({ regulator: e.target.value as SupplySettings['regulator'] })}>
        <option value="none">None</option><option value="linear">7805 linear</option><option value="buck">Buck converter</option>
      </select></label>
      <Pick label="Load" value={s.load} options={[[100, '100 mA'], [500, '500 mA']] as const} onChange={load => change({ load })} />
    </div>
    <Metrics items={[
      ['Raw ripple', `${m.ripple.toFixed(2)} V`],
      ['Output', m.outRipple < .05 ? `${m.out.average.toFixed(2)} V` : `${m.out.min.toFixed(1)} to ${m.out.max.toFixed(1)} V`, regulated ? steady ? 'good' : 'bad' : undefined],
      ['Regulator heat', regulated ? `${m.heat.toFixed(2)} W` : 'None', m.chip > 125 ? 'bad' : undefined],
    ]} />
    <p className="lab-note">Assumes 0.7 V per diode, a 90% efficient buck converter and no heatsink. {s.rectifier === 'none' && 'The capacitor and regulator need a rectifier first: AC would destroy them.'}</p>
  </Lab>
}
