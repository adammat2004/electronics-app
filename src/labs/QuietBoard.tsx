import Lab, { type Experiment } from './Lab'
import { useExperiment } from './useExperiment'
import Plot from '../components/Plot'
import { Metrics, Pick, Tick } from '../components/LessonKit'
import { boardNoise, switching, type Quiet } from '../sim/field'

const INITIAL: Quiet = { ground: 'shared', motorCap: false, supply: 'none', cable: 'loose', shield: 'none', filter: false, gate: 10 }
const STEP = 4.9
/** What the four kinds of noise look like on a scope. Each is a wave of size 1 over 0 to 10 ms. */
const SHAPE = {
  ground: (t: number) => t % 5 < 2.5 ? 1 : 0,
  sparks: (t: number) => Math.sin(t * 91) * Math.sin(t * 37 + 1) * (Math.sin(t * 5.3) > .2 ? 1 : .15),
  supply: (t: number) => -Math.exp(-(t % 2.5) * 2.2),
  cable: (t: number) => Math.sin(t * 7.5),
}

export default function QuietBoard() {
  const [s, change, reset] = useExperiment('quiet-board', INITIAL)
  const { parts, total } = boardNoise(s), fet = switching(s.gate)
  const signal = (t: number) => (Object.keys(SHAPE) as (keyof typeof SHAPE)[]).reduce((sum, k) => sum + parts[k] * SHAPE[k](t), 0)
  const ground = s.ground === 'shared' ? 'The motor’s 2 A still flows through the wire that the sensor uses as its zero.' : null
  const source = ground ?? (!s.motorCap ? 'The motor’s brushes are still sparking.' : s.supply === 'none' ? 'The 5 V rail dips each time the motor switches.' : s.supply === 'small' ? `The supply still adds ${parts.supply.toFixed(0)} mV. A 100 nF capacitor is fast, but too small for a dip this long.` : null)
  const cable = source ?? (s.cable === 'loose' ? 'The sensor’s wires still lie beside the motor’s.' : s.cable === 'apart' ? `The cable still picks up ${parts.cable.toFixed(0)} mV.` : null)
  const shield = cable ?? (s.shield === 'both' ? 'With both ends connected, the shield is another ground wire, and current flows through it.' : s.shield === 'none' ? 'Add a shield.' : null)
  const last = shield ?? (total > STEP ? `${total.toFixed(1)} mV of noise is left. One step of the ADC is ${STEP} mV.` : null)
  const steps: Experiment[] = [
    {
      title: 'Whose ground is it?',
      body: 'A greenhouse controller reads a soil sensor and drives a 2 A pump. The scope shows the sensor’s signal, which should be a flat line. The biggest problem is the block shape that follows the pump.',
      task: 'Find the shared path and remove it.',
      hint: 'Give the sensor a ground wire of its own, back to one common point.',
      error: ground,
      success: 'A star ground. It costs one more wire, and no filter could have done the same.',
    },
    {
      title: 'Quieten the source',
      body: 'Two kinds of noise come from the pump’s motor. Its brushes spark thousands of times a second. And each time it switches on, it pulls the 5 V rail down for a moment.',
      task: 'Stop the sparks at the motor and hold the supply steady at the chip.',
      hint: 'Put 100 nF across the motor. At the chip, use a small capacitor for fast spikes and a 470 µF one for longer dips.',
      error: source,
      success: 'Small capacitors are fast, and large ones have stamina. You often see them side by side for just that reason.',
    },
    {
      title: 'Untangle the cables',
      body: 'What’s left looks like a smooth wave. The sensor’s two wires run beside the pump’s cable for half a metre, with a gap between them.',
      task: 'Get the cable’s share below 10 mV without a shield.',
      hint: 'Move it away and twist the two wires together.',
      error: s.shield !== 'none' ? 'Try it without the shield first.' : cable,
      success: 'Twisting did more than distance, and it’s free.',
    },
    {
      title: 'Down to one step',
      body: `The Arduino’s ADC can’t see anything smaller than ${STEP} mV. Get below that and the noise disappears from your readings. A shielded cable helps, if you connect its screen correctly. So does an RC filter at the pin.`,
      task: `Fit a shield the right way and bring the total under ${STEP} mV.`,
      hint: 'Connect the screen at one end only. Then add the filter.',
      error: last,
      success: 'Notice the order: ground, source, path, and only then the filter. The filter was easy because there was so little left to do.',
    },
    {
      title: 'Don’t disturb the neighbours',
      body: 'The board is quiet inside. In the test lab, though, it fails: the pump’s MOSFET switches in 30 nanoseconds, and edges that sharp radiate. A larger gate resistor slows it down, but a slow MOSFET gets hot. It has no heatsink and may waste 0.5 W.',
      task: 'Pass the radiation limit and keep the MOSFET below 0.5 W, with the noise still under one step.',
      hint: 'Try 220 Ω.',
      error: last ?? (fet.over > 0 ? `It’s ${fet.over.toFixed(0)} dB over the limit.` : fet.watts > .5 ? `The MOSFET wastes ${fet.watts.toFixed(2)} W.` : null),
      success: 'As slow as it can be and as fast as it must be. The board passes, and the plants get watered.',
    },
  ]
  return <Lab id="quiet-board" steps={steps} reset={reset} hardware={<>
    <p>You can see all of this at home with an Arduino, a potentiometer as the sensor, a small 5 V motor and the MOSFET circuit from the fan project. A cheap USB oscilloscope helps, but the Serial Plotter shows a lot.</p>
    <ol>
      <li>Wire it badly on purpose: one long ground wire for everything, and the sensor’s wires next to the motor’s. Plot <code>analogRead(A0)</code> while the motor runs.</li>
      <li>Fix one thing at a time and plot again. Write down the highest and lowest reading each time.</li>
      <li>Solder 100 nF directly across the motor’s terminals. Keep its legs short.</li>
      <li>Give the sensor its own ground wire to the Arduino’s GND pin.</li>
      <li>Twist the sensor’s wires: about one turn per centimetre, easily done with a drill turning slowly.</li>
      <li>Add 1 kΩ in series with A0, and 100 nF from A0 to ground.</li>
    </ol>
  </>}>
    <Plot x={[0, 10]} y={[-150, 215]} xTicks={[[0, '0'], [5, '5'], [10, '10 ms']]} yTicks={[[-100, '−100'], [0, '0'], [100, '100'], [200, '200 mV']]} label={`Noise on the sensor signal: ${total.toFixed(1)} millivolts in total.`}
      lines={[{ label: 'Error on the sensor’s signal', color: total <= STEP ? '#50efc7' : '#fbbe68', points: Array.from({ length: 700 }, (_, i) => [i / 70, signal(i / 70)]) }]} />
    <div className="lab-controls">
      <Pick label="Sensor’s ground" value={s.ground} options={[['shared', 'Shared with the pump'], ['star', 'Its own wire']] as const} onChange={v => change({ ground: v })} />
      <Tick label="100 nF across the motor" checked={s.motorCap} onChange={v => change({ motorCap: v })} />
      <Pick label="Capacitors at the chip" value={s.supply} options={[['none', 'None'], ['small', '100 nF'], ['both', '100 nF and 470 µF']] as const} onChange={v => change({ supply: v })} />
      <Pick label="Sensor’s cable" value={s.cable} options={[['loose', 'Loose, beside the pump’s'], ['apart', 'Moved away'], ['twisted', 'Moved away and twisted']] as const} onChange={v => change({ cable: v })} />
      <Pick label="Shield" value={s.shield} options={[['none', 'None'], ['one', 'Connected at one end'], ['both', 'Connected at both ends']] as const} onChange={v => change({ shield: v })} />
      <Tick label="RC filter at the pin" checked={s.filter} onChange={v => change({ filter: v })} />
      <Pick label="Gate resistor" value={s.gate} options={[[10, '10 Ω'], [47, '47 Ω'], [220, '220 Ω'], [1000, '1 kΩ']]} onChange={v => change({ gate: v })} />
    </div>
    <Metrics items={[['Ground', `${parts.ground.toFixed(0)} mV`, parts.ground > 10 ? 'bad' : 'good'], ['Sparks', `${parts.sparks.toFixed(0)} mV`, parts.sparks > 10 ? 'bad' : 'good'], ['Supply', `${parts.supply.toFixed(0)} mV`, parts.supply > 10 ? 'bad' : 'good'], ['Cable', `${parts.cable.toFixed(0)} mV`, parts.cable > 10 ? 'bad' : 'good'], ['All together', `${total.toFixed(1)} mV`, total <= STEP ? 'good' : 'bad'], ['Radiation', fet.over > 0 ? `${fet.over.toFixed(0)} dB too much` : 'passes', fet.over > 0 ? 'bad' : 'good'], ['MOSFET heat', `${fet.watts.toFixed(2)} W`, fet.watts > .5 ? 'bad' : 'good']]} />
    <p className="lab-note">The sizes are typical, not exact. Separate noises don’t simply add up: the biggest one dominates, so always fix that first.</p>
  </Lab>
}
