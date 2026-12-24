import { useState } from 'react'
import { Link } from 'react-router-dom'
import Lesson from '../components/Lesson'
import { Metrics, Pick, Prose, Slide, TryIt } from '../components/LessonKit'
import Plot from '../components/Plot'
import { curve } from '../sim/curve'
import { aliasOf } from '../sim/signals'
import type { Question } from '../components/Quiz'

const ID = 'sampling'
const QUIZ: Question[] = [
  { text: 'You want to record sounds up to 4,000 Hz. How often must you sample, at the very least?', opts: ['4,000 times a second', 'More than 8,000 times a second', '1,000 times a second'], right: 1, why: 'More than twice the highest frequency. In practice you’d use 10,000 or more.' },
  { text: 'You sampled too slowly and a false slow wave appears in your data. Can software remove it?', opts: ['Yes, with a digital filter', 'No, it looks exactly like a real one'], right: 1, why: 'Once the samples are taken, nothing tells the two apart. The filter has to come before the ADC.' },
  { text: 'A 10-bit ADC measures 0 to 5 V. How big is one step?', opts: ['About 5 mV', 'About 50 mV', 'About 0.5 V'], right: 0, why: '5 V ÷ 1,024 steps is 4.9 mV.' },
]
const CHIPS = [['uno', 'Arduino Uno: 10 bits, 5 V', 5, 10], ['uno11', 'Uno with 1.1 V reference: 10 bits', 1.1, 10], ['esp', 'ESP32: 12 bits, 3.3 V', 3.3, 12], ['ads', 'ADS1115: 15 bits, 4.096 V', 4.096, 15]] as const

export default function Sampling() {
  const [frequency, setFrequency] = useState(3)
  const [rate, setRate] = useState(40)
  const [chip, setChip] = useState<string>('uno')
  const wave = (t: number) => Math.sin(2 * Math.PI * frequency * t)
  const dots = Array.from({ length: rate + 1 }, (_, i) => [i / rate, wave(i / rate)] as [number, number])
  const seen = aliasOf(frequency, rate), fooled = seen < frequency - .01
  const [, , volts, bits] = CHIPS.find(([id]) => id === chip)!
  const step = volts / 2 ** bits * 1000
  return <Lesson id={ID} goals={4} quiz={QUIZ} lead="In old films, wagon wheels sometimes turn backwards. The camera didn’t take pictures often enough to follow them. Your analogRead() can be fooled in exactly the same way.">
    <Prose>
      <h2>A wave becomes a row of dots</h2>
      <p>A microcontroller can’t follow a voltage continuously. It measures, waits, then measures again. Each measurement is a <strong>sample</strong>, and the number per second is the <strong>sample rate</strong>.</p>
      <p>Between two samples it knows nothing. If the wave goes up and comes back down in the gap, that never happened as far as your sketch can tell.</p>
    </Prose>
    <TryIt lesson={ID} title="Catch the wave" goals={[
      ['Give the 3 Hz wave at least 10 samples per cycle, and see how well the dots follow it.', frequency === 3 && rate >= 30],
      ['Now fool yourself: sample a 9 Hz wave 10 times a second.', frequency === 9 && rate === 10],
      ['Keep the 9 Hz wave and raise the rate until the frequency you see is the real one.', frequency === 9 && !fooled],
    ]}>
      <Plot x={[0, 1]} y={[-1.1, 1.1]} xTicks={[[0, '0'], [.5, '0.5'], [1, '1 s']]} yTicks={[[-1, '−1'], [0, '0'], [1, '1']]} label={`A ${frequency} hertz wave sampled ${rate} times a second. The samples look like ${seen.toFixed(0)} hertz.`}
        lines={[{ label: 'Real wave', color: '#7486ad', points: curve(0, 1, wave, 400) }, { label: 'What the samples show', color: '#fbbe68', points: dots }]}>
        {(sx, sy) => dots.map(([t, v]) => <circle key={t} cx={sx(t)} cy={sy(v)} r="4" fill="#fbbe68" />)}
      </Plot>
      <div className="lab-controls">
        <Slide label="Real wave" value={frequency} min={1} max={15} unit="Hz" onChange={setFrequency} />
        <Slide label="Sample rate" value={rate} min={5} max={60} text={`${rate} per second`} onChange={setRate} />
      </div>
      <Metrics items={[['Real frequency', `${frequency} Hz`], ['You’d measure', `${seen.toFixed(0)} Hz`, fooled ? 'bad' : 'good'], ['Samples per cycle', (rate / frequency).toFixed(1), rate / frequency > 2 ? 'good' : 'bad']]} />
    </TryIt>
    <Prose>
      <h2>Twice as fast, and then some</h2>
      <p>The slow wave that isn’t there is called an <strong>alias</strong>. To avoid it, sample <strong>more than twice as fast</strong> as the highest frequency in the signal. That limit is named after Harry Nyquist. Five to ten times as fast gives you a shape you’d recognise.</p>
      <p>You can’t always know what else is in a signal, so put a low-pass filter in front of the pin to remove anything too fast. The <Link to="/projects/active-filter">active filter project</Link> builds one. Music is sampled 44,100 times a second because we hear up to about 20,000 Hz.</p>
      <h2>How fine are the steps?</h2>
      <p>The sample rate says how <em>often</em> you measure. The number of <strong>bits</strong> says how <em>finely</em>. An ADC with 10 bits splits its range into 1,024 steps, and nothing smaller than one step can be seen.</p>
    </Prose>
    <TryIt lesson={ID} first={3} title="See a tenth of a degree" goals={[
      ['This thermometer gives 10 mV for each degree, from 0 to 1 V. Choose an ADC that can show a change of 0.1 °C.', step < 1],
    ]}>
      <div className="lab-controls"><Pick label="ADC" value={chip} options={CHIPS.map(([id, name]) => [id, name] as const)} onChange={setChip} /></div>
      <Metrics items={[['Steps', (2 ** bits).toLocaleString('en')], ['One step', `${step.toFixed(2)} mV`, step < 1 ? 'good' : 'bad'], ['That’s', `${(step / 10).toFixed(step < 1 ? 3 : 2)} °C`, step < 1 ? 'good' : 'bad']]} />
      <p className="lab-note">A lower reference voltage makes smaller steps too. The ESP32’s steps are small, but its ADC is noisy and not quite straight, so a chip like the ADS1115 is more trustworthy.</p>
    </TryIt>
    <Prose>
      <h2>Keep an even beat</h2>
      <p>The rule only works if the samples are evenly spaced. A <code className="code-inline">delay(10)</code> plus a few prints isn’t 100 times a second. Use the <code className="code-inline">millis()</code> pattern you know, or a hardware timer for fast signals.</p>
    </Prose>
  </Lesson>
}
