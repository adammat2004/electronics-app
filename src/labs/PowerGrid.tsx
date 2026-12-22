import Lab, { type Experiment } from './Lab'
import { useExperiment } from './useExperiment'
import { Metrics, Pick, Slide } from '../components/LessonKit'
import { GENERATOR_V, grid, type GridSettings } from '../sim/ac'

const INITIAL: GridSettings = { supply: 'ac', up: 1, down: 4, kW: 20, ohms: 4 }
const volts = (v: number) => v >= 1000 ? `${+(v / 1000).toFixed(1)} kV` : `${v.toFixed(0)} V`

const Coils = ({ x, off }: { x: number; off: boolean }) => <g transform={`translate(${x} 118)`} fill="none" stroke={off ? '#a4aabd' : '#6046e8'} strokeWidth="3" strokeLinecap="round" strokeDasharray={off ? '4 5' : undefined}>
  <path d="M-8 -27a9 9 0 0 1 0 18a9 9 0 0 1 0 18a9 9 0 0 1 0 18M8 -27a9 9 0 0 0 0 18a9 9 0 0 0 0 18a9 9 0 0 0 0 18M-2 -30V30M2 -30V30" />
</g>

function Diagram({ s, r }: { s: GridSettings; r: ReturnType<typeof grid> }) {
  const lit = r.houseV >= 207 && r.houseV <= 253
  const heat = Math.min(1, r.lossPct / 25)
  return <svg className="lab-diagram wide-text" viewBox="0 0 520 236" role="img" aria-label={`Generator at 1 kilovolt ${s.supply.toUpperCase()}, line at ${volts(r.lineV)} carrying ${r.amps.toFixed(0)} amps and wasting ${r.lossPct.toFixed(1)}% as heat. The houses get ${volts(r.houseV)}.`}>
    <circle cx="52" cy="118" r="29" fill="#fff" stroke="#343d61" strokeWidth="3" />
    <path d={s.supply === 'ac' ? 'M37 118Q44.500 98 52 118T67 118' : 'M37 112H67M37 124H45M48 124H56M59 124H67'} fill="none" stroke="#f08a24" strokeWidth="3.5" strokeLinecap="round" />
    <text x="52" y="170" textAnchor="middle">Generator</text><text x="52" y="189" className="small" textAnchor="middle">{volts(GENERATOR_V)}</text>
    <path d="M81 118H112M148 118H172M348 118H372M408 118H436" stroke="#343d61" strokeWidth="3" />
    <Coils x={130} off={s.up === 1} /><Coils x={390} off={s.down === 1} />
    <text x="130" y="170" textAnchor="middle" className="small">{s.up === 1 ? 'None' : `1 : ${s.up}`}</text><text x="390" y="170" textAnchor="middle" className="small">{s.down === 1 ? 'None' : `${s.down} : 1`}</text>
    {[190, 260, 330].map(x => <path key={x} d={`M${x - 18} 188L${x} 56L${x + 18} 188M${x - 26} 84H${x + 26}M${x - 13} 150L${x + 9} 118M${x + 13} 150L${x - 9} 118`} fill="none" stroke="#7d86a3" strokeWidth="2.5" />)}
    <path d="M172 118Q176 92 190 88Q225 106 260 88Q295 106 330 88Q344 92 348 118" fill="none" stroke={r.lossPct > 5 ? '#e5484d' : '#343d61'} strokeWidth={s.ohms > 8 ? 2.500 : 4.500} />
    {r.lossPct > 5 && <path d="M218 68q8 -8 0 -16t0 -16M296 68q8 -8 0 -16t0 -16" fill="none" stroke="#e5484d" strokeWidth="3" strokeLinecap="round" opacity={.35 + heat * .65} />}
    <text x="260" y="28" textAnchor="middle">{volts(r.lineV)}, {r.amps < 10 ? r.amps.toFixed(1) : r.amps.toFixed(0)} A</text>
    <text x="260" y="214" textAnchor="middle" style={{ fill: r.lossPct > 5 ? '#b42318' : undefined }}>{r.lossKW.toFixed(r.lossKW < 10 ? 1 : 0)} kW lost as heat</text>
    <path d="M436 104L470 74L504 104V146H436Z" fill="#fff" stroke="#343d61" strokeWidth="3" strokeLinejoin="round" />
    <rect x="449" y="110" width="16" height="16" fill={lit ? '#ffc94a' : '#5d6480'} /><rect x="476" y="110" width="16" height="16" fill={lit ? '#ffc94a' : '#5d6480'} />
    <text x="470" y="170" textAnchor="middle">Houses</text><text x="470" y="189" textAnchor="middle" className="small">{volts(r.houseV)}</text>
  </svg>
}

export default function PowerGrid() {
  const [s, change, reset] = useExperiment('power-grid', INITIAL)
  const r = grid(s)
  const homes = r.houseV >= 207 && r.houseV <= 253
  const steps: Experiment[] = [
    {
      title: 'Send it down the wire',
      body: 'A generator makes 1 kV AC, and a village is a long cable run away. The cable has 4 Ω of resistance. Power is voltage times current, so 20 kW at 1 kV means 20 A. The cable turns some of that into heat: current squared times resistance.',
      task: 'Without a step-up transformer, raise the power to 100 kW and watch the loss.',
      hint: 'Drag the Power slider all the way to the right. Leave Step up on None.',
      error: s.up !== 1 ? 'Set Step up to None for this first test.' : s.supply !== 'ac' ? 'Keep the generator on AC.' : s.kW < 100 ? `At ${s.kW} kW the cable wastes ${r.lossPct.toFixed(0)}%. Go up to 100 kW.` : null,
      success: '100 A through 4 Ω wastes 40 kW, which is 40% of the power. Five times the current made 25 times the heat.',
    },
    {
      title: 'Swap current for voltage',
      body: 'A transformer trades one for the other. A 1 : 10 step-up gives ten times the voltage at a tenth of the current, so the same power gets through. A tenth of the current makes a hundredth of the heat.',
      task: 'Keep sending 100 kW, but get the loss below 1%.',
      hint: 'Try each step-up ratio. The loss falls with the square of the ratio.',
      error: s.supply !== 'ac' ? 'Transformers need AC.' : s.kW < 100 ? 'Set the power to 100 kW.' : s.ohms !== 4 ? 'Keep the 4 Ω cable.' : r.lossPct >= 1 ? `The loss is ${r.lossPct.toFixed(1)}%. Use a higher line voltage.` : null,
      success: 'That’s why long lines run at hundreds of thousands of volts. The high voltage isn’t there to make more power. It’s there to waste less.',
    },
    {
      title: 'Make it safe to use',
      body: 'Nobody wants 10 kV in their kitchen. A second transformer near the houses brings the voltage back down. A home in Europe expects 230 V, give or take 10%.',
      task: 'Choose a step-down ratio that gives the houses 207 to 253 V, with the line loss still below 1%.',
      hint: 'Divide the line voltage by 230. For 10 kV that’s about 43.',
      error: s.supply !== 'ac' ? 'Transformers need AC.' : s.kW < 100 ? 'Set the power to 100 kW.' : r.lossPct >= 1 ? 'The line loss is too high. Step the voltage up first.' : !homes ? `The houses get ${volts(r.houseV)}. Try a different step-down ratio.` : null,
      success: 'Two transformers and a thin wire deliver 100 kW with almost nothing lost. Real grids do this in several stages.',
    },
    {
      title: 'Why not DC?',
      body: 'A transformer works because its magnetic field keeps changing. The changing field pushes current through the second coil. Steady DC makes a steady field.',
      task: 'Leave the transformers in and switch the generator to DC.',
      hint: 'Use the Generator menu.',
      error: s.supply !== 'dc' ? 'Switch the generator to DC.' : !r.blocked ? 'Leave at least one transformer in the circuit to see what it does with DC.' : null,
      success: 'Nothing reaches the houses. For real, the first coil would also be close to a short circuit on DC, and its breaker would trip. Long DC lines do exist, but they need power electronics at each end.',
    },
    {
      title: 'Save on copper',
      body: 'Metal is expensive. A cable with a quarter of the copper costs far less to buy and hang, but its resistance is four times higher: 16 Ω.',
      task: 'Use the thin cable, send 100 kW, and keep the loss below 0.5% with the right voltage at the houses.',
      hint: 'Four times the resistance needs half the current. Double the line voltage, then work out a new step-down ratio.',
      error: s.supply !== 'ac' ? 'Switch the generator back to AC.' : s.ohms !== 16 ? 'Choose the thin cable.' : s.kW < 100 ? 'Set the power to 100 kW.' : r.lossPct >= .5 ? `The loss is ${r.lossPct.toFixed(1)}%. Halve the current again.` : !homes ? `The houses get ${volts(r.houseV)}. Change the step-down ratio.` : null,
      success: '20 kV and 5 A lose only 0.4 kW in the thin cable. Doubling the voltage paid for itself in copper.',
    },
  ]
  return <Lab id="power-grid" steps={steps} reset={reset} hardware={<>
    <p><strong>This one stays in the simulator.</strong> A transformer that steps up even a small AC voltage can make a dangerous one, so don’t build a model grid at home.</p>
    <p>You can see the same effect safely with a battery:</p>
    <ol>
      <li>Connect a 5 V supply to a small 5 V, 100 mA load through a 10 Ω resistor. The resistor stands in for a long cable.</li>
      <li>Measure the voltage across the 10 Ω resistor and across the load. The current times 10 Ω is the voltage the cable steals.</li>
      <li>Now use a 12 V supply, the same resistor and a small 12 V to 5 V buck converter next to the load. The cable carries less current, so it steals less.</li>
      <li>Look at the substation nearest your home from the pavement. The number on its sign is the voltage arriving there. Never go past the fence.</li>
    </ol>
  </>}>
    <Diagram s={s} r={r} />
    <div className="lab-controls">
      <Pick label="Generator" value={s.supply} options={[['ac', 'AC'], ['dc', 'DC']] as const} onChange={supply => change({ supply })} />
      <Pick label="Step up" value={s.up} options={[[1, 'None'], [5, '1 : 5'], [10, '1 : 10'], [20, '1 : 20']] as const} onChange={up => change({ up })} />
      <Pick label="Step down" value={s.down} options={[[1, 'None'], [4, '4 : 1'], [21, '21 : 1'], [43, '43 : 1'], [87, '87 : 1']] as const} onChange={down => change({ down })} />
      <Pick label="Cable" value={s.ohms} options={[[4, 'Thick, 4 Ω'], [16, 'Thin, 16 Ω']] as const} onChange={ohms => change({ ohms })} />
      <Slide label="Power" value={s.kW} min={10} max={100} step={5} unit="kW" onChange={kW => change({ kW })} />
    </div>
    <Metrics items={[
      ['Line current', `${r.amps.toFixed(1)} A`],
      ['Lost in cable', `${r.lossPct.toFixed(1)}%`, r.blocked ? undefined : r.lossPct < 1 ? 'good' : r.lossPct > 5 ? 'bad' : undefined],
      ['At the houses', volts(r.houseV), homes ? 'good' : r.houseV > 253 ? 'bad' : undefined],
    ]} />
    <p className="lab-note">Assumes ideal transformers and a cable with resistance only. The cable’s 4 Ω counts both wires, there and back.</p>
  </Lab>
}
