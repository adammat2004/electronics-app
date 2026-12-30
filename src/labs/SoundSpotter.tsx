import Lab, { type Experiment } from './Lab'
import { useExperiment } from './useExperiment'
import Plot from '../components/Plot'
import { Metrics, Pick, Slide } from '../components/LessonKit'
import { SLICES, spotter, type Spotter } from '../sim/ml'

const INITIAL: Spotter & { where: 'device' | 'cloud'; every: number } = { bands: 8, hidden: 8, bits: 32, threshold: 20, where: 'cloud', every: 100 }
const ROOM = 20

export default function SoundSpotter() {
  const [s, change, reset] = useExperiment('sound-spotter', INITIAL)
  const base = spotter(s), device = s.where === 'device'
  // The network hears half a second at a time, so waiting longer than that leaves gaps.
  const gaps = s.every > SLICES * 20 ? SLICES * 20 / s.every : 1
  const m = { ...base, caught: base.caught * gaps }
  const mA = device ? 5 + 50 * Math.min(1, m.ms / s.every) : 125
  const days = 2000 / mA / 24
  const curve = Array.from({ length: 51 }, (_, i) => spotter({ ...s, threshold: i * 2 })).map(c => ({ ...c, caught: c.caught * gaps }))
  const accurate = m.right >= 99 ? null : `It tells the sounds apart ${m.right.toFixed(1)}% of the time. ${s.bands < 16 ? 'Eight pitch bands blur glass into cutlery.' : 'Give it more neurons.'}`
  const small = m.kB <= ROOM ? null : `The model takes ${m.kB.toFixed(0)} kB. There are ${ROOM} kB free.`
  const calm = m.falseAlarms > 1 ? `It cries wolf ${m.falseAlarms < 10 ? m.falseAlarms.toFixed(1) : m.falseAlarms.toFixed(0)} times a week. Raise the threshold.` : gaps < 1 ? 'It hears half a second, then ignores the next half. A crash can fall in the gap.' : m.caught < 95 ? `It misses ${(100 - m.caught).toFixed(0)}% of real breaks. ${m.right >= 99 ? 'Lower the threshold.' : 'A better network is needed.'}` : null
  const steps: Experiment[] = [
    {
      title: 'Give it enough to go on',
      body: `Half a second of sound is cut into ${SLICES} slices, and each slice into pitch bands from low to high. That grid of loudness values is what the network sees. Breaking glass is a sharp crash that rings on at high pitch.`,
      task: 'Choose the pitch bands and hidden neurons so that it tells glass from other sounds at least 99% of the time.',
      hint: 'Use 16 bands or more, and 32 neurons.',
      error: accurate,
      success: 'Each step up in size helps less than the last. Going from 32 to 64 neurons would hardly show.',
    },
    {
      title: 'Make it fit',
      body: `Your sketch, the microphone buffer and Wi-Fi leave ${ROOM} kB free on the ESP32. The weights are stored as 32-bit floats, which take 4 bytes each.`,
      task: `Get the model under ${ROOM} kB and keep the 99%.`,
      hint: 'Store the weights as 8-bit whole numbers.',
      error: small ?? accurate,
      success: 'A quarter of the size for a loss you can barely measure. The chip’s 8-bit instructions make it quicker too.',
    },
    {
      title: 'How sure is sure enough?',
      body: 'The network gives a score from 0 to 100. You choose the score that sets off the alarm. An ordinary home makes about 2,000 loud sounds a week, so even one mistake in a thousand is two false alarms.',
      task: 'Set the threshold so there’s at most 1 false alarm a week and at least 95% of real breaks are caught.',
      hint: 'Raise it slowly, and stop as soon as false alarms drop below 1.',
      error: small ?? calm,
      success: 'Rare events make this hard. Always work out the false alarms per week, not just the percentage right.',
    },
    {
      title: 'Listen without listening in',
      body: 'At the moment the board streams everything it hears to a server. That’s about 2.8 GB of your private life every day, and the radio never sleeps.',
      task: 'Move the decision onto the device.',
      hint: 'Change “Decide in”.',
      error: !device ? 'Every word spoken in the room still leaves the house.' : small ?? calm,
      success: 'Now the only thing it sends is “glass, 03:12”. Sound is processed and forgotten within a second.',
    },
    {
      title: 'Ten days on a battery',
      body: 'The spotter runs ten times a second at the moment. Between runs the processor naps, with the microphone still on. More pitch bands mean more sums to prepare for each run.',
      task: 'Get at least 10 days from the 2,000 mAh battery, with everything else still passing.',
      hint: 'Each run hears half a second of sound, so four runs a second miss nothing. 16 bands are enough with 32 neurons.',
      error: !device ? 'Keep the decision on the device.' : small ?? calm ?? (days < 10 ? `It lasts ${days.toFixed(1)} days. Run less often, or cut the time spent on each run.` : null),
      success: 'Accurate, small, private and portable. Every one of those limited the others, and that balance is the job of an edge AI engineer.',
    },
  ]
  return <Lab id="sound-spotter" steps={steps} reset={reset} hardware={<>
    <p>You need an ESP32-S3 board and an I2S microphone such as the INMP441. A free Edge Impulse account does the training.</p>
    <ol>
      <li>Connect the microphone: 3.3 V, GND, and its SCK, WS and SD pins to three GPIO pins. Tie L/R to GND.</li>
      <li>Collect at least 5 minutes of glass sounds and 10 minutes of ordinary life: cutlery, keys, doors, TV. Use recordings with a free licence. Don’t break glass for it.</li>
      <li>In Edge Impulse, choose MFE features and a small neural network. Look at the confusion matrix after training.</li>
      <li>Export it as an Arduino library with the quantised (int8) option, and check the RAM figure it gives.</li>
      <li>Play test sounds from across the room, not just next to the microphone. Then leave it running for a week and count its mistakes.</li>
    </ol>
    <p>Treat it as an experiment. It isn’t a replacement for a certified burglar alarm.</p>
  </>}>
    <Plot x={[0, 100]} y={[0, 100]} xTicks={[[0, '0'], [25, '25'], [50, '50'], [75, '75'], [100, 'Threshold']]} yTicks={[[0, '0'], [50, '50'], [100, '100']]} label={`At threshold ${s.threshold} it catches ${m.caught.toFixed(0)}% of breaks with ${m.falseAlarms.toFixed(1)} false alarms a week.`}
      lines={[{ label: 'Breaks caught (%)', color: '#50efc7', points: curve.map((c, i) => [i * 2, c.caught]) }, { label: 'False alarms a week', color: '#fbbe68', points: curve.map((c, i) => [i * 2, c.falseAlarms]) }]}>
      {sx => <path d={`M${sx(s.threshold)} 14V200`} stroke="#fff" strokeWidth="2" strokeDasharray="5 5" />}
    </Plot>
    <div className="lab-controls">
      <Pick label="Pitch bands" value={s.bands} options={[[8, '8'], [16, '16'], [32, '32']] as const} onChange={bands => change({ bands })} />
      <Pick label="Hidden neurons" value={s.hidden} options={[[8, '8'], [16, '16'], [32, '32'], [64, '64']] as const} onChange={hidden => change({ hidden })} />
      <Pick label="Weights stored as" value={s.bits} options={[[32, '32-bit float'], [8, '8-bit integer']] as const} onChange={bits => change({ bits })} />
      <Pick label="Decide in" value={s.where} options={[['cloud', 'The cloud'], ['device', 'The device']] as const} onChange={where => change({ where })} />
      <Pick label="Run every" value={s.every} options={[[100, '100 ms'], [250, '250 ms'], [1000, '1 second']]} onChange={every => change({ every })} />
      <Slide label="Threshold" value={s.threshold} min={0} max={100} onChange={threshold => change({ threshold })} />
    </div>
    <Metrics items={[['Tells sounds apart', `${m.right.toFixed(1)}%`, m.right >= 99 ? 'good' : 'bad'], ['Model size', `${m.kB.toFixed(1)} kB`, small ? 'bad' : 'good'], ['Battery', `${days.toFixed(1)} days`, days >= 10 ? 'good' : 'bad'], ['Breaks caught', `${m.caught.toFixed(0)}%`, m.caught >= 95 ? 'good' : 'bad'], ['False alarms a week', m.falseAlarms < 10 ? m.falseAlarms.toFixed(1) : m.falseAlarms.toFixed(0), m.falseAlarms <= 1 ? 'good' : 'bad'], ['Each run takes', `${m.ms.toFixed(0)} ms`]]} />
    <p className="lab-note">Sizes are exact. Accuracy follows a simplified curve, because a real one depends on your recordings.</p>
  </Lab>
}
