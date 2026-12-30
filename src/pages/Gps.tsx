import { useState } from 'react'
import Lesson from '../components/Lesson'
import { Metrics, Pick, Prose, Slide, Sort, TryIt } from '../components/LessonKit'
import { sorted, type SortCase } from '../content/sort'
import { distanceTo, PLACE, SATELLITES } from '../sim/motion'
import type { Question } from '../components/Quiz'

const ID = 'gps'
const QUIZ: Question[] = [
  { text: 'What does a GPS receiver send to the satellites?', opts: ['Its position', 'A request', 'Nothing at all'], right: 2, why: 'It only listens. That’s why any number of receivers can use the system, and why nobody can track you through GPS alone.' },
  { text: 'Why does it need a fourth satellite?', opts: ['For safety', 'To work out the error in its own cheap clock', 'To see through clouds'], right: 1, why: 'Three distances fix a point in space. The fourth reveals the time, because only one clock setting makes all four agree.' },
  { text: 'Your GPS shows the robot 4 metres from where it is. Is it broken?', opts: ['Yes', 'No, that’s normal'], right: 1, why: 'A few metres is typical in the open. Next to tall buildings it’s often worse.' },
]
const PLACES: SortCase[] = [
  ['A tractor in an open field', 'Works well', 'There’s sky in every direction, so it can hear many satellites.'],
  ['A robot vacuum in a flat', 'Won’t work', 'Roofs block the signal, which is weaker than the radio noise around it.'],
  ['A cyclist between tall buildings', 'Works badly', 'Signals bounce off the walls and arrive late, so distances come out too long.'],
  ['A weather balloon', 'Works well', 'Nothing in the way. Use a module that isn’t limited to 18 km of height.'],
]
const COLORS = ['#0b37c4', '#c76a1b', '#0c7a58']
const S = 15, X = 110, Y = 325

export default function Gps() {
  const [x, setX] = useState(4)
  const [y, setY] = useState(12)
  const [heard, setHeard] = useState(1)
  const [clock, setClock] = useState(0)
  const [places, setPlaces] = useState<Record<number, string>>({})
  const errors = SATELLITES.map((_, i) => Math.abs(distanceTo([x, y], i) - distanceTo(PLACE, i)))
  const fits = (i: number) => errors[i] < .25
  const mirror = fits(0) && fits(1) && errors[2] > 1
  // In the second experiment the receiver's clock is off, which makes every distance too long by 3.
  const wrong = 3 - clock
  const map = (radius: (i: number) => number, count: number, label: string, marker?: [number, number]) => <svg className="lab-diagram" viewBox="0 0 560 340" role="img" aria-label={label}>
    <defs><clipPath id="gps-map"><rect x="60" y="10" width="440" height="320" /></clipPath></defs>
    <rect x="60" y="10" width="440" height="320" fill="#eef1f6" />
    <g clipPath="url(#gps-map)">{SATELLITES.slice(0, count).map(([a, b], i) => <circle key={i} cx={X + a * S} cy={Y - b * S} r={Math.max(0, radius(i)) * S} fill="none" stroke={COLORS[i]} strokeWidth="2.5" />)}</g>
    {SATELLITES.slice(0, count).map(([a, b], i) => <g key={i}><circle cx={X + a * S} cy={Y - b * S} r="13" fill={COLORS[i]} /><text x={X + a * S} y={Y - b * S + 6} textAnchor="middle" style={{ fill: '#fff' }}>{i + 1}</text></g>)}
    {marker && <path d={`M${X + marker[0] * S - 9} ${Y - marker[1] * S}h18m-9 -9v18`} stroke="#c93a2b" strokeWidth="4" />}
  </svg>
  return <Lesson id={ID} goals={4} quiz={QUIZ} lead="More than 24 satellites circle the Earth, each calling out the time. From the tiny delays in those calls, a chip the size of a stamp works out where you are to within a few metres.">
    <Prose>
      <h2>Distance from delay</h2>
      <p>Every GPS satellite carries an atomic clock and keeps sending “it’s now this time, and I’m here”. Radio travels 300 metres in a microsecond, so if the message is 70 milliseconds old, the satellite is 21,000 km away.</p>
      <p>One distance puts you somewhere on a circle around that satellite. A second gives another circle. You must be where they cross. Here it is on a flat map. The real thing does it with spheres.</p>
    </Prose>
    <TryIt lesson={ID} title="Find yourself" goals={[
      ['With satellites 1 and 2, move the cross to the wrong crossing, above them.', heard >= 2 && mirror],
      ['Turn on satellite 3, which rules that place out. Move the cross to where all three circles meet.', heard === 3 && fits(0) && fits(1) && fits(2)],
    ]}>
      {map(i => distanceTo(PLACE, i), heard, `A map with ${heard} circles. The cross is at ${x}, ${y}.`, [x, y])}
      <div className="lab-controls">
        <Pick label="Satellites heard" value={heard} options={[[1, '1'], [2, '1 and 2'], [3, '1, 2 and 3']] as const} onChange={setHeard} />
        <Slide label="Cross, left to right" value={x} min={0} max={22} step={.25} text={x.toFixed(2)} onChange={setX} />
        <Slide label="Cross, up and down" value={y} min={0} max={20.5} step={.25} text={y.toFixed(2)} onChange={setY} />
      </div>
      <Metrics items={SATELLITES.slice(0, heard).map((_, i) => [`Satellite ${i + 1}`, fits(i) ? 'fits' : `off by ${errors[i].toFixed(1)}`, fits(i) ? 'good' : 'bad'])} />
      <p className="lab-note">Distances are in thousands of kilometres. The map is simplified: real satellites are about 20,000 km up.</p>
    </TryIt>
    <Prose>
      <h2>The clock problem</h2>
      <p>Your receiver doesn’t have an atomic clock. If its cheap one is wrong by a thousandth of a second, every distance is wrong by 300 km. But it’s the <em>same</em> error for every satellite, and that’s the way out: only one clock setting makes all the circles meet in a point.</p>
    </Prose>
    <TryIt lesson={ID} first={2} title="Set the clock from space" goals={[
      ['The circles don’t meet, because your clock is wrong. Correct it until they do.', Math.abs(wrong) < .1],
    ]}>
      {map(i => distanceTo(PLACE, i) + wrong, 3, `Three circles that ${Math.abs(wrong) < .1 ? 'meet in one point' : 'don’t meet'}.`)}
      <div className="lab-controls"><Slide label="Clock correction" value={clock} min={0} max={6} step={.25} text={`${(clock * 3.336).toFixed(1)} ms`} onChange={setClock} /></div>
      <Metrics items={[['Circles', Math.abs(wrong) < .1 ? 'meet in one point' : wrong > 0 ? 'overlap: distances too long' : 'fall short: distances too short', Math.abs(wrong) < .1 ? 'good' : 'bad']]} />
      <p className="lab-note">So one satellite more than the geometry needs gives you the exact time as well. Power stations and phone networks use GPS just for that.</p>
    </TryIt>
    <TryIt lesson={ID} first={3} title="Where will it work?" goals={[['Judge these four places.', sorted(PLACES, places)]]}>
      <Sort cases={PLACES} options={['Works well', 'Works badly', 'Won’t work']} answers={places} onAnswer={setPlaces} />
    </TryIt>
    <Prose>
      <h2>On your desk</h2>
      <p>A module such as the NEO-6M needs power and one wire: its TX pin to your board’s RX pin. It sends lines of text once a second, at 9,600 baud. In the project that follows, you’ll write the code that reads them.</p>
      <ul>
        <li>The first fix can take a minute or more, because it has to download where the satellites are. Put it by a window with the antenna facing the sky.</li>
        <li>GPS is American. Europe’s Galileo, Russia’s GLONASS and China’s BeiDou work the same way, and most modules listen to several.</li>
        <li>For centimetres instead of metres, use <strong>RTK</strong>: a second receiver at a known place sends corrections.</li>
      </ul>
    </Prose>
  </Lesson>
}
