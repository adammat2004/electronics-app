import { useState } from 'react'
import Lesson from '../components/Lesson'
import { Metrics, Pick, Prose, Slide, Sort, TryIt } from '../components/LessonKit'
import Plot from '../components/Plot'
import { sorted, type SortCase } from '../content/sort'
import { audio, loudness } from '../sim/signals'
import { curve } from '../sim/curve'
import type { Question } from '../components/Quiz'

const ID = 'audio-amps'
const QUIZ: Question[] = [
  { text: 'You double an amplifier’s power. How much louder does it sound?', opts: ['Twice as loud', 'A little louder: 3 dB', 'Ten times as loud'], right: 1, why: 'You can just about notice 3 dB. Sounding twice as loud takes about ten times the power.' },
  { text: 'Music sounds harsh at full volume, and the meter shows flat tops on the wave. What’s happening?', opts: ['The speaker is too small', 'The amplifier is clipping', 'The file is damaged'], right: 1, why: 'The output wants to go higher than the supply allows. Turn it down or raise the supply.' },
  { text: 'Why does a class D amplifier stay cool?', opts: ['It has a fan', 'Its transistors are only ever fully on or fully off', 'It plays more quietly'], right: 1, why: 'It’s fast PWM with a filter. A switch that’s fully on or fully off wastes very little, just like the MOSFETs you’ve used.' },
]
const PARTS: SortCase[] = [
  ['Thump and bass below 200 Hz', 'Woofer', 'Slow, deep sounds need a big cone that moves a lot of air.'],
  ['The shimmer of a cymbal', 'Tweeter', 'A light cone a couple of centimetres wide can move 10,000 times a second.'],
  ['A capacitor in series protects this one', 'Tweeter', 'It blocks low frequencies, which would tear a tweeter apart.'],
  ['An inductor in series feeds this one', 'Woofer', 'It passes the low frequencies and holds back the high ones.'],
]

export default function AudioAmps() {
  const [gain, setGain] = useState(2)
  const [supply, setSupply] = useState(5)
  const [ohms, setOhms] = useState(8)
  const [watts, setWatts] = useState(1)
  const [metres, setMetres] = useState(1)
  const [parts, setParts] = useState<Record<number, string>>({})
  const a = audio(1, gain, supply, ohms), dB = loudness(88, watts, metres)
  const wave = (t: number) => Math.max(-a.limit, Math.min(a.limit, a.wanted * Math.sin(2 * Math.PI * t)))
  return <Lesson id={ID} goals={6} quiz={QUIZ} lead="A phone’s headphone signal is about a volt and can barely move a paper cone. An amplifier copies its shape and adds muscle. Ask for more than it can give, and the shape breaks.">
    <Prose>
      <h2>From a volt to a shove</h2>
      <p>A <strong>loudspeaker</strong> is a coil in front of a magnet. Current one way pushes the cone out, and the other way pulls it in. Its coil is rated in ohms, usually 4 or 8.</p>
      <p>An op-amp can make the voltage bigger, but it can’t supply amps. A power amplifier can. Its power comes from the voltage at the peak of the wave:</p>
      <div className="formula">power = peak voltage² ÷ (2 × speaker ohms)</div>
    </Prose>
    <TryIt lesson={ID} title="Loud and clean" goals={[
      ['On a 5 V supply, turn up the gain until the tops go flat.', supply === 5 && a.clipped],
      ['Get at least 6 W with no clipping. A 5 V supply can’t do it.', a.watts >= 6 && !a.clipped],
      ['Get at least 12 W, clean, without going above a 12 V supply.', a.watts >= 12 && !a.clipped && supply <= 12],
    ]}>
      <Plot x={[0, 2]} y={[-20, 20]} xTicks={[[0, ''], [1, ''], [2, '2 waves']]} yTicks={[[-10, '−10'], [0, '0 V'], [10, '10']]} label={`The output ${a.clipped ? `clips at ${a.limit} volts` : `peaks at ${a.peak} volts without clipping`}.`}
        lines={[{ label: 'What you asked for', color: '#66779f', dash: true, points: curve(0, 2, t => a.wanted * Math.sin(2 * Math.PI * t), 160) }, { label: 'What the speaker gets', color: a.clipped ? '#ff8a7a' : '#50efc7', points: curve(0, 2, wave, 160) }]} />
      <div className="lab-controls">
        <Slide label="Gain" value={gain} min={1} max={20} onChange={setGain} />
        <Pick label="Supply" value={supply} options={[[5, '5 V'], [12, '12 V'], [19, '19 V']] as const} onChange={setSupply} />
        <Pick label="Speaker" value={ohms} options={[[8, '8 Ω'], [4, '4 Ω']] as const} onChange={setOhms} />
      </div>
      <Metrics items={[['Peak voltage', `${a.peak} V`, a.clipped ? 'bad' : 'good'], ['Power', `${a.watts.toFixed(1)} W`], ['Peak current', `${a.amps.toFixed(1)} A`]]} />
      <p className="lab-note">The input is 1 V at its peak. This is a bridge amplifier, which drives both ends of the speaker, so it can swing to within about a volt of the supply in both directions.</p>
    </TryIt>
    <Prose>
      <h2>Your ears count in decibels</h2>
      <p>Loudness is measured in <strong>decibels</strong> (dB), which count multiplications rather than additions. Ten times the power is always +10 dB. Double the power is +3 dB. Twice as far away is −6 dB.</p>
      <p>A speaker’s <strong>sensitivity</strong> says how loud it is from 1 W at 1 metre. It’s often a cheaper route to loud than a bigger amplifier.</p>
    </Prose>
    <TryIt lesson={ID} first={3} title="Chase the loudness" goals={[
      ['At 1 metre, find the power that’s 10 dB louder than 1 W.', metres === 1 && watts === 10],
      ['Move back to 4 metres and reach at least 88 dB again. Look how much power that takes.', metres === 4 && dB >= 88],
    ]}>
      <div className="lab-controls">
        <Pick label="Power" value={watts} options={[[1, '1 W'], [2, '2 W'], [5, '5 W'], [10, '10 W'], [20, '20 W'], [50, '50 W']] as const} onChange={setWatts} />
        <Pick label="Listener at" value={metres} options={[[1, '1 metre'], [2, '2 metres'], [4, '4 metres']] as const} onChange={setMetres} />
      </div>
      <Metrics items={[['Loudness', `${dB.toFixed(0)} dB`, dB >= 88 ? 'good' : undefined], ['Compared with 1 W at 1 m', `${dB >= 88 ? '+' : '−'}${Math.abs(dB - 88).toFixed(0)} dB`]]} />
      <p className="lab-note">This speaker gives 88 dB from 1 W at 1 metre. Conversation is about 60 dB. Hours above 85 dB damage your hearing.</p>
    </TryIt>
    <TryIt lesson={ID} first={5} title="Woofer or tweeter?" goals={[['One cone can’t do everything. Share out the work.', sorted(PARTS, parts)]]}>
      <Sort cases={PARTS} options={['Woofer', 'Tweeter']} answers={parts} onAnswer={setParts} />
    </TryIt>
    <Prose>
      <h2>Class AB or class D</h2>
      <p>A <strong>class AB</strong> amplifier follows the wave smoothly and turns a lot of its supply into heat. A <strong>class D</strong> amplifier switches hundreds of thousands of times a second, like fast PWM, and a coil smooths the result. It wastes about a tenth as much and hardly needs a heatsink.</p>
      <p>Chips such as the PAM8403 (3 W from USB) and the TPA3116 (up to 50 W) are class D, and boards with them cost a few euro. Keep speaker wires short and thick, and never let the two outputs of a bridge amplifier touch each other or ground.</p>
    </Prose>
  </Lesson>
}
