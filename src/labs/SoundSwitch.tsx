import { useMemo } from 'react'
import Lab, { type Experiment } from './Lab'
import { useExperiment } from './useExperiment'
import { Metrics, Pick, Slide } from '../components/LessonKit'
import Plot from '../components/Plot'
import { CLAP_AT, clapSwitch, type ClapSettings } from '../sim/opamp'

const INITIAL: ClapSettings = { bias: 0, rf: 10, threshold: 2.6, envelope: false, gap: 0 }

export default function SoundSwitch() {
  const [s, change, reset] = useExperiment('sound-switch', INITIAL)
  const m = useMemo(() => clapSwitch(s), [s])
  const amplified = m.swing >= 1.5 && !m.clipped
  const biased = s.bias === 2.5
  const listens = m.speechPulses === 0 && m.clapPulses > 0
  const base = !biased ? 'Set the bias back to 2.5 V.' : !amplified ? 'Get the amplifier right first: a big clap that isn’t clipped.' : null
  const steps: Experiment[] = [
    {
      title: 'Lift the signal',
      body: 'A microphone’s signal swings above and below zero. This op-amp runs from a single 5 V supply, so it can’t output anything below 0 V and chops off the bottom half.',
      task: 'Choose a bias voltage that gives the signal the most room in both directions.',
      hint: 'The output can move between 0 V and 5 V. Rest it halfway.',
      error: !biased ? s.bias === 0 ? 'With no bias, everything below zero is lost.' : `${s.bias} V leaves more room on one side than the other.` : null,
      success: 'Two equal resistors from 5 V to ground make 2.5 V. The signal now rests in the middle and swings both ways.',
    },
    {
      title: 'Turn it up',
      body: 'A clap gives about 20 mV, far too little to switch anything. The op-amp’s gain is 1 + RF ÷ 1 kΩ. More gain makes a bigger signal, until it hits the supply and flattens. That’s clipping.',
      task: 'Make the clap swing at least 1.5 V without clipping.',
      hint: 'You need a gain of roughly 100. Try each feedback resistor.',
      error: !biased ? 'Set the bias back to 2.5 V.' : m.clipped ? `A gain of ${m.gain} pushes the clap into the supply rails.` : m.swing < 1.5 ? `The clap only swings ${m.swing.toFixed(2)} V.` : null,
      success: '100 kΩ gives a gain of 101, so 20 mV becomes 2 V. A capacitor in series with the 1 kΩ resistor keeps the 2.5 V bias from being amplified too.',
    },
    {
      title: 'Ignore the talking',
      body: 'A comparator answers one question: is this voltage above that one? Set its threshold too low and it triggers on speech. Too high and it misses the clap.',
      task: 'Set the threshold so that talking does nothing but the clap switches the output on.',
      hint: 'Talking peaks at about 3 V and the clap at about 4.5 V. Go in between.',
      error: base ?? (m.speechPulses > 0 ? 'Talking still triggers it. Raise the threshold.' : m.clapPulses === 0 ? 'The clap doesn’t reach the threshold. Lower it.' : null),
      success: `It ignores the talking. But look at the pulses: one clap switches the output ${m.clapPulses} times, once for nearly every wobble of the sound.`,
    },
    {
      title: 'Follow the outline',
      body: 'A lamp that flips on every pulse would end up on or off at random. A diode and a capacitor hold the peaks and draw the outline of the clap, called its envelope.',
      task: 'Add the envelope detector and look at how many pulses are left.',
      hint: 'Tick Envelope detector. Keep the threshold between the talking and the clap.',
      error: base ?? (!s.envelope ? 'Add the envelope detector.' : !listens ? 'Adjust the threshold: only the clap should trigger it.' : null),
      success: 'Far fewer pulses, but not always one. As the outline fades it still ripples across the threshold a few times.',
    },
    {
      title: 'Make up your mind',
      body: 'Hysteresis uses two thresholds: a higher one to switch on and a lower one to switch off. Small ripples can’t cross the gap between them. One resistor from the comparator’s output back to its input does it.',
      task: 'Add enough hysteresis to get exactly one pulse from the clap, and none from talking.',
      hint: 'The gap has to be bigger than the ripple. Start with 0.3 V.',
      error: base ?? (!s.envelope ? 'Keep the envelope detector.' : m.speechPulses > 0 ? 'Talking triggers it. Raise the threshold a little.' : m.clapPulses === 0 ? 'The clap no longer reaches the switch-on level. Lower the threshold.' : m.clapPulses > 1 ? `One clap still gives ${m.clapPulses} pulses. Widen the gap.` : s.gap === 0 ? 'You found a lucky threshold. Add some hysteresis so that it works for every clap.' : null),
      success: 'One clap, one clean pulse. Feed it into a flip-flop that toggles and you have a lamp you can clap on and off.',
    },
  ]
  const at = (list: number[]): [number, number][] => list.map((v, i) => [i * m.dt * 1000, v])
  return <Lab id="sound-switch" steps={steps} reset={reset} hardware={<>
    <ol>
      <li>Parts: an electret microphone, an MCP6002 dual op-amp, 10 kΩ ×4, 1 kΩ, 100 kΩ, 1 MΩ and 12 kΩ resistors, a 10 kΩ potentiometer, a 1N4148 diode, 100 nF, 1 µF and 10 µF capacitors, an LED with 470 Ω, and 5 V from the Arduino.</li>
      <li>Power the microphone from 5 V through 10 kΩ. Take its signal through 100 nF to the first op-amp’s + input.</li>
      <li>Two 10 kΩ resistors make 2.5 V. Join that point to the same + input through a 100 kΩ resistor, so the microphone isn’t loaded down.</li>
      <li>100 kΩ goes from the output to the − input, then 1 kΩ and 10 µF in series from the − input to ground.</li>
      <li>Diode from the output to a 1 µF capacitor and 12 kΩ resistor to ground. This is the envelope.</li>
      <li>The second op-amp is the comparator. Its + input takes the envelope through 10 kΩ, its − input takes the potentiometer’s middle leg, and 1 MΩ from its output back to its + input adds a little hysteresis. Use a smaller resistor for a wider gap.</li>
      <li>Put 100 nF across the chip’s supply pins and the LED with 470 Ω on the output.</li>
    </ol>
    <p>The diode takes about 0.6 V off the envelope, so set the threshold lower than in the simulator. <a href="https://www.microchip.com/en-us/product/MCP6002" target="_blank" rel="noreferrer">MCP6002 datasheet</a></p>
  </>}>
    <div className="plot-pair"><Plot x={[0, 400]} y={[0, 5]} xTicks={[[0, '0'], [200, '200'], [400, '400 ms']]} yTicks={[[0, '0 V'], [2.5, '2.5'], [5, '5 V']]}
      label={`Amplified sound: talking, then a clap that swings ${m.swing.toFixed(2)} volts. Threshold ${s.threshold} volts. The output pulses ${m.speechPulses} times for talking and ${m.clapPulses} times for the clap.`}
      lines={[
        { label: 'Amplified sound', color: s.envelope ? '#6d6a9a' : '#50efc7', points: at(m.amp) },
        ...(s.envelope ? [{ label: 'Envelope', color: '#50efc7', points: at(m.detected) }] : []),
        { label: s.gap ? 'Switch-on and switch-off levels' : 'Threshold', color: '#fbbe68', dash: true, points: [[0, s.threshold + s.gap / 2], [400, s.threshold + s.gap / 2]] },
      ]}>
      {(sx, sy) => <>
        {s.gap > 0 && <path d={`M${sx(0)} ${sy(s.threshold - s.gap / 2)}H${sx(400)}`} stroke="#fbbe68" strokeWidth="2.6" strokeDasharray="7 6" />}
        <g fontSize="15" fontWeight="600" fill="#e6e5f4" textAnchor="middle"><text x={sx(90)} y={sy(.35)}>Talking</text><text x={sx(CLAP_AT * 1000 + 45)} y={sy(.35)}>Clap</text></g>
      </>}
    </Plot>
    <Plot x={[0, 400]} y={[-.1, 1.2]} xTicks={[[0, '0'], [200, '200'], [400, '400 ms']]} yTicks={[[0, 'Off'], [1, 'On']]} label="Comparator output over time" lines={[{ label: 'Comparator output', color: '#ff8a7d', points: at(m.out.map(Number)) }]} /></div>
    <div className="lab-controls">
      <Pick label="Bias" value={s.bias} options={[[0, '0 V'], [1, '1 V'], [2.5, '2.5 V'], [4, '4 V']] as const} onChange={bias => change({ bias })} />
      <Pick label="Feedback resistor (RF)" value={s.rf} options={[[10, '10 kΩ'], [47, '47 kΩ'], [100, '100 kΩ'], [1000, '1 MΩ']] as const} onChange={rf => change({ rf })} />
      <Slide label="Threshold" value={s.threshold} min={2.5} max={4.9} step={.1} unit="V" onChange={threshold => change({ threshold })} />
      <Pick label="Hysteresis" value={s.gap} options={[[0, 'None'], [.1, '0.1 V'], [.3, '0.3 V'], [.6, '0.6 V']] as const} onChange={gap => change({ gap })} />
      <label className="inline"><input type="checkbox" checked={s.envelope} onChange={e => change({ envelope: e.target.checked })} />Envelope detector</label>
    </div>
    <Metrics items={[['Gain', `${m.gain}×`, m.clipped ? 'bad' : undefined], ['Pulses from talking', `${m.speechPulses}`, m.speechPulses ? 'bad' : 'good'], ['Pulses from the clap', `${m.clapPulses}`, m.clapPulses === 1 ? 'good' : undefined]]} />
    <p className="lab-note">{m.clipped ? 'The signal is clipping: it hits 0 V or 5 V and the top or bottom goes flat.' : 'Assumes an op-amp that can reach both supply rails, and an ideal diode.'}</p>
  </Lab>
}
