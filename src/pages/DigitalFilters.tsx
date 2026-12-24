import { useMemo, useState } from 'react'
import Lesson from '../components/Lesson'
import LessonCode from '../components/LessonCode'
import { Metrics, Pick, Prose, Slide, Tick, TryIt } from '../components/LessonKit'
import Plot from '../components/Plot'
import { applyFilter, judgeFilter, tankReadings, type FilterKind } from '../sim/signals'
import type { Question } from '../components/Quiz'

const ID = 'digital-filters'
const QUIZ: Question[] = [
  { text: 'You average more readings. What gets worse?', opts: ['The noise', 'The delay before a real change shows', 'The sample rate'], right: 1, why: 'Old readings hold the average back. Less noise always costs some delay.' },
  { text: 'An ultrasonic sensor is right most of the time but now and then reports a wild number. Which filter suits?', opts: ['Median', 'Moving average', 'None'], right: 0, why: 'The median ignores a wild value completely. An average lets it pull the result.' },
  { text: 'In level += 0.1 * (reading − level), what does a smaller number than 0.1 do?', opts: ['Smooths more and reacts more slowly', 'Smooths less', 'Makes it louder'], right: 0, why: 'Each new reading moves the result a smaller part of the way.' },
]

export default function DigitalFilters() {
  const [kind, setKind] = useState<FilterKind>('none')
  const [n, setN] = useState(5)
  const [spikes, setSpikes] = useState(false)
  const raw = useMemo(() => tankReadings(spikes), [spikes])
  const { out, wobble, delay, worst } = useMemo(() => {
    const out = applyFilter(raw, kind, n)
    return { out, ...judgeFilter(out) }
  }, [raw, kind, n])
  const quiet = kind !== 'none' && wobble < 1
  return <Lesson id={ID} goals={5} quiz={QUIZ} lead="Print any sensor and the last digits dance about. A few lines of code can hold them still. The skill is in doing it without hiding the changes you care about.">
    <Prose>
      <h2>Three filters worth knowing</h2>
      <ul>
        <li><strong>Moving average:</strong> keep the last few readings in an array and average them.</li>
        <li><strong>Exponential smoothing:</strong> move part of the way towards each new reading. It’s one line and needs no array.</li>
        <li><strong>Median:</strong> sort the last few readings and take the middle one. Wild values end up at the edges, where they’re ignored.</li>
      </ul>
      <p>You’ve removed noise with a capacitor and an op-amp. This is the same idea after the reading has been taken, so you can change it by typing.</p>
    </Prose>
    <TryIt lesson={ID} title="Calm a water level" goals={[
      ['Pick the moving average and get the wobble below 1 cm.', kind === 'mean' && !spikes && quiet],
      ['Smooth so hard that a real change takes over a second to show.', kind !== 'none' && delay > 1],
      ['Add wild readings, as from splashes. See what one does to a moving average.', spikes && kind === 'mean'],
      ['Find a filter that keeps every steady reading within 4 cm and still reacts within half a second.', spikes && worst < 4 && delay <= .5],
    ]}>
      <Plot x={[0, 20]} y={[0, 100]} xTicks={[[0, '0'], [5, '5'], [10, '10'], [15, '15'], [20, '20 s']]} yTicks={[[0, '0'], [40, '40'], [60, '60'], [100, '100']]} label={`Tank level in centimetres, rising from 40 to 60 after 10 seconds. The filtered line wobbles by ${wobble.toFixed(1)} and reacts after ${delay.toFixed(1)} seconds.`}
        lines={[{ label: 'Readings', color: '#66779f', points: raw.map((v, i) => [i / 10, v]) }, { label: 'After the filter', color: '#50efc7', points: out.map((v, i) => [i / 10, v]) }]} />
      <div className="lab-controls">
        <Pick label="Filter" value={kind} options={[['none', 'None'], ['mean', 'Moving average'], ['smooth', 'Exponential smoothing'], ['median', 'Median']] as const} onChange={setKind} />
        <Slide label="Readings used" value={n} min={3} max={31} step={2} text={kind === 'smooth' ? `${n} (factor ${(2 / (n + 1)).toFixed(2)})` : String(n)} onChange={setN} />
        <Tick label="Add wild readings" checked={spikes} onChange={setSpikes} />
      </div>
      <Metrics items={[['Wobble', `${wobble.toFixed(1)} cm`, wobble < 1 ? 'good' : wobble > 3 ? 'bad' : undefined], ['Furthest off', `${worst.toFixed(1)} cm`, worst < 4 ? 'good' : 'bad'], ['Reacts after', `${delay.toFixed(1)} s`, delay > 1 ? 'bad' : 'good']]} />
      <p className="lab-note">Ten readings a second. The water really is at 40 cm, then rises to 60 at the 10-second mark.</p>
    </TryIt>
    <LessonCode lesson={ID} n={4} title="Smoothing in one line" />
    <Prose>
      <h2>Which one, then?</h2>
      <ul>
        <li>Start with exponential smoothing. It’s often all you need.</li>
        <li>Wild readings? Take the median of 5 first, then smooth.</li>
        <li>Is a slow drift the problem, and not the fast noise? Subtract a <em>very</em> smooth copy from the signal. What’s left is only the quick changes. That’s a <strong>high-pass filter</strong>, and it’s how a pulse sensor finds your heartbeat.</li>
      </ul>
      <p>Filters can’t repair a signal that was sampled too slowly, and they can’t replace good wiring. Remove the noise at its source first.</p>
    </Prose>
  </Lesson>
}
