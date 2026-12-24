import Lab, { type Experiment } from './Lab'
import { useExperiment } from './useExperiment'
import Plot from '../components/Plot'
import { Metrics, Pick, Slide } from '../components/LessonKit'
import { audio, loudness } from '../sim/signals'
import { curve } from '../sim/curve'

const INITIAL = { cells: 2, ohms: 8, gain: 20, kind: 'ab', cap: 47, driver: 'small' }
const MAX_AMPS = 3, AH = 2.6

export default function SpeakerAmp() {
  const [s, change, reset] = useExperiment('speaker-amp', INITIAL)
  const supply = s.cells * 3.7, a = audio(1, s.gain, supply, s.ohms), most = audio(100, 1, supply, s.ohms)
  // Music averages about a tenth of its peak-level power.
  const average = a.watts / 10, draw = s.kind === 'd' ? average / .85 + .45 : average / .2 + 1.15
  const hours = s.cells * 3.7 * AH / draw
  const crossover = 1e6 / (2 * Math.PI * s.ohms * s.cap)
  const dB = loudness(s.driver === 'small' ? 85 : 91, a.watts, 2)
  const amps = a.amps > MAX_AMPS ? `The peaks reach ${a.amps.toFixed(1)} A. The amplifier chip shuts down above ${MAX_AMPS} A.` : null
  const clean = amps ?? (a.clipped ? 'The tops are flat. Turn the gain down.' : a.watts < 10 ? `That’s ${a.watts.toFixed(1)} W. ${most.watts < 10 ? 'This battery and speaker can’t reach 10 W.' : 'Turn the gain up.'}` : null)
  const lasts = clean ?? (hours < 12 ? `It plays for ${hours.toFixed(0)} hours. ${s.kind === 'ab' ? 'Most of the battery becomes heat in the amplifier.' : 'Turn the gain down a little.'}` : null)
  const treble = lasts ?? (crossover < 2500 ? `The tweeter gets everything above ${(crossover / 1000).toFixed(1)} kHz. That’s too low, and it will burn out.` : crossover > 4000 ? `The tweeter only starts at ${(crossover / 1000).toFixed(1)} kHz, and the woofer gives up at 3. There’s a hole in between.` : null)
  const steps: Experiment[] = [
    {
      title: 'Enough voltage',
      body: 'A Bluetooth board gives a signal of 1 V at its peak. You want 10 W of clean sound from a battery of lithium cells, 3.7 V each. The amplifier chip handles up to 3 A.',
      task: 'Choose a battery and a speaker that could reach 10 W before clipping, with no more than 3 A.',
      hint: 'Three cells with a 4 Ω speaker, or four cells with 8 Ω.',
      error: most.watts < 10 ? `The most you can get clean is ${most.watts.toFixed(1)} W. Use more voltage, or a lower resistance.` : most.amps > MAX_AMPS ? `At full swing the speaker takes ${most.amps.toFixed(1)} A. That’s too much for the chip.` : null,
      success: 'Half the ohms gives twice the power from the same voltage, and takes twice the current. Batteries make that trade worthwhile.',
    },
    {
      title: 'Set the gain',
      body: 'Too little gain and you’ll never use the power you have. Too much, and the amplifier tries to go beyond its supply. Clipped waves sound harsh, and their extra high frequencies can burn out a tweeter.',
      task: 'Set the gain so that a full signal gives at least 10 W with no clipping.',
      hint: 'The peak voltage equals the gain, because the input peaks at 1 V. Go to just under the clipping level.',
      error: clean,
      success: 'Now the volume control can go all the way up without distortion.',
    },
    {
      title: 'Last the whole party',
      body: 'Music is mostly quiet: its average power is about a tenth of the peaks. That’s where a class AB amplifier is at its worst, turning four fifths of what it draws into heat.',
      task: 'Get at least 12 hours from the battery.',
      hint: 'Switch to class D.',
      error: lasts,
      success: 'Same sound, about four times the playing time, and no heatsink.',
    },
    {
      title: 'Protect the tweeter',
      body: 'The box has a woofer for the low notes and a tweeter for the high ones. A capacitor in series with the tweeter blocks the bass. The woofer fades above 3 kHz.',
      task: 'Choose a capacitor that hands over between 2.5 and 4 kHz.',
      hint: 'Crossover = 1 ÷ (2π × ohms × farads). Try 15 µF for a 4 Ω tweeter, or 6.8 µF for 8 Ω.',
      error: treble,
      success: 'It’s the RC filter you know, with the tweeter as its resistor. Use a non-polarised capacitor, because audio goes both ways.',
    },
    {
      title: 'Fill the garden',
      body: 'Outside, there are no walls to throw the sound back. Your friends sit 2 metres away and want 95 dB at the loudest moments. Doubling the power would only add 3 dB.',
      task: 'Reach 95 dB at 2 metres, with everything else still in order.',
      hint: 'Fit the larger, more sensitive speaker.',
      error: treble ?? (dB < 95 ? `It reaches ${dB.toFixed(1)} dB.` : null),
      success: 'The better speaker gave you 6 dB, as much as a four times bigger amplifier would have. Keep the hours short: 95 dB is loud enough to hurt your hearing within an hour.',
    },
  ]
  return <Lab id="speaker-amp" steps={steps} reset={reset} hardware={<>
    <p>You need a class D amplifier board (TPA3110 or similar), a Bluetooth audio receiver board, a speaker or two, and a 12 V supply. Start with the plug-in supply and move to batteries later.</p>
    <ol>
      <li>Connect the receiver’s left, right and ground to the amplifier’s input. Use short, shielded cable.</li>
      <li>Connect the speaker to + and − of one output. Neither of these is ground on a bridge amplifier, so never join them to anything else.</li>
      <li>Turn the volume right down, power up, then raise it slowly.</li>
      <li>Do you hear a whine when Bluetooth connects? The two boards are disturbing each other through the supply. Give the receiver its own small regulator.</li>
      <li>Put the speaker in a closed box. Without one, the sound from the back cancels the bass from the front.</li>
      <li>For batteries, buy a ready-made 3-cell pack with a protection board, and its matching charger. Never build a pack from loose cells.</li>
    </ol>
  </>}>
    <Plot x={[0, 2]} y={[-16, 16]} xTicks={[[0, ''], [1, ''], [2, '']]} yTicks={[[-10, '−10'], [0, '0 V'], [10, '10']]} label={`Output to the speaker, ${a.clipped ? 'clipped' : 'clean'}, peaking at ${a.peak.toFixed(1)} volts.`}
      lines={[{ label: 'Wanted', color: '#66779f', dash: true, points: curve(0, 2, t => a.wanted * Math.sin(2 * Math.PI * t), 160) }, { label: 'Speaker', color: a.clipped ? '#ff8a7a' : '#50efc7', points: curve(0, 2, t => Math.max(-a.limit, Math.min(a.limit, a.wanted * Math.sin(2 * Math.PI * t))), 160) }]} />
    <div className="lab-controls">
      <Pick label="Battery" value={s.cells} options={[[2, '2 cells, 7.4 V'], [3, '3 cells, 11.1 V'], [4, '4 cells, 14.8 V']]} onChange={v => change({ cells: v })} />
      <Pick label="Speaker resistance" value={s.ohms} options={[[8, '8 Ω'], [4, '4 Ω']]} onChange={v => change({ ohms: v })} />
      <Slide label="Gain" value={s.gain} min={1} max={25} onChange={v => change({ gain: v })} />
      <Pick label="Amplifier" value={s.kind} options={[['ab', 'Class AB'], ['d', 'Class D']]} onChange={v => change({ kind: v })} />
      <Pick label="Tweeter capacitor" value={s.cap} options={[[1, '1 µF'], [3.3, '3.3 µF'], [6.8, '6.8 µF'], [15, '15 µF'], [47, '47 µF']]} onChange={v => change({ cap: v })} />
      <Pick label="Speaker" value={s.driver} options={[['small', 'Small, 85 dB'], ['large', 'Large, 91 dB']]} onChange={v => change({ driver: v })} />
    </div>
    <Metrics items={[['Peak power', `${a.watts.toFixed(1)} W`, a.watts >= 10 && !a.clipped ? 'good' : 'bad'], ['Peak current', `${a.amps.toFixed(1)} A`, a.amps > MAX_AMPS ? 'bad' : 'good'], ['Wasted as heat', `${(draw - average).toFixed(1)} W`], ['Playing time', `${hours.toFixed(0)} hours`, hours >= 12 ? 'good' : 'bad'], ['Crossover', `${(crossover / 1000).toFixed(1)} kHz`, crossover >= 2500 && crossover <= 4000 ? 'good' : 'bad'], ['At 2 metres', `${dB.toFixed(1)} dB`, dB >= 95 ? 'good' : undefined]]} />
    <p className="lab-note">Speakers are rated in dB from 1 W at 1 metre. The battery holds 2.6 Ah.</p>
  </Lab>
}
