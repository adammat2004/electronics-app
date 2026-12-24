import { useState } from 'react'
import Lesson from '../components/Lesson'
import { Choice, Metrics, Pick, Prose, Slide, TryIt } from '../components/LessonKit'
import Plot from '../components/Plot'
import { curve } from '../sim/curve'
import { bestPoint, PANEL, panelCurrent, withLoad } from '../sim/field'
import type { Question } from '../components/Quiz'

const ID = 'solar-power'
const QUIZ: Question[] = [
  { text: 'What does an MPPT controller do?', opts: ['Turns the panel to follow the sun', 'Keeps the panel at the voltage where it gives the most power', 'Stores energy'], right: 1, why: 'It’s a buck converter that keeps adjusting itself. The battery gets its own voltage, and the panel gets the one it likes best.' },
  { text: 'A 20 W panel in Ireland in December gets about 1 hour of full sun a day. About how much energy reaches the battery?', opts: ['480 Wh', '200 Wh', '15 Wh'], right: 2, why: '20 W × 1 hour is 20 Wh, and about a quarter is lost on the way.' },
  { text: 'A leaf covers one cell of a panel. What happens?', opts: ['You lose one cell’s worth', 'You can lose half the power or more', 'Nothing'], right: 1, why: 'The cells are in series, so the shaded one holds back the current of its neighbours.' },
]
const MONTHS = [['jun', 'June', 5], ['mar', 'March', 3], ['dec', 'December', 1]] as const

export default function SolarPower() {
  const [ohms, setOhms] = useState(60)
  const [sky, setSky] = useState(100)
  const [link, setLink] = useState<'direct' | 'mppt'>('direct')
  const [month, setMonth] = useState<string>('jun')
  const [watts, setWatts] = useState(10)
  const sun = sky / 100, load = withLoad(ohms, sun), best = bestPoint(sun), share = load.watts / best.watts
  const direct = 12.8 * panelCurrent(12.8, 1), mppt = bestPoint(1).watts * .95
  const hours = MONTHS.find(([id]) => id === month)![2], daily = watts * hours * .75
  return <Lesson id={ID} goals={5} quiz={QUIZ} lead="A solar panel isn’t a battery. Ask it for too much current and its voltage collapses. Ask for too little and you waste the sun. Somewhere in between is a sweet spot, and it moves with every cloud.">
    <Prose>
      <h2>What a panel gives</h2>
      <p>Light knocks electrons loose in silicon, and each cell gives about half a volt. A “12 V” panel has 36 in series, so with nothing connected it reads about {PANEL.voc} V. That’s its <strong>open-circuit voltage</strong>.</p>
      <p>The current depends on how much light there is. Half the sun gives half the current at nearly the same voltage. Power is the two multiplied together, and it’s highest at the bend in the curve: the <strong>maximum power point</strong>.</p>
    </Prose>
    <TryIt lesson={ID} title="Find the sweet spot" goals={[
      ['In full sun, choose the load that gets at least 98% of the panel’s power.', sky === 100 && share >= .98],
      ['A cloud comes: drop to 20% sun without touching the load. See how little you get.', sky === 20 && share < .5],
      ['Find the new sweet spot under the cloud.', sky === 20 && share >= .98],
    ]}>
      <Plot x={[0, 22]} y={[0, 22]} xTicks={[[0, '0'], [6, '6'], [12, '12'], [18, '18'], [22, '22 V']]} yTicks={[[0, '0 W'], [10, '10'], [20, '20']]} label={`Panel power against voltage at ${sky} percent sun. The load sits at ${load.volts.toFixed(1)} volts and gets ${load.watts.toFixed(1)} of ${best.watts.toFixed(1)} watts.`}
        lines={[{ label: 'Power from the panel', color: '#50efc7', points: curve(0, 22, v => v * panelCurrent(v, sun)) }]}>
        {(sx, sy) => <><path d={`M${sx(best.volts)} ${sy(0)}V${sy(best.watts)}`} stroke="#8d9bbd" strokeDasharray="5 5" /><circle cx={sx(load.volts)} cy={sy(load.watts)} r="8" fill="#fbbe68" stroke="#10131f" strokeWidth="2.5" /></>}
      </Plot>
      <div className="lab-controls">
        <Slide label="Load" value={ohms} min={5} max={100} unit="Ω" onChange={setOhms} />
        <Slide label="Sun" value={sky} min={10} max={100} step={10} unit="%" onChange={setSky} />
      </div>
      <Metrics items={[['Voltage', `${load.volts.toFixed(1)} V`], ['Power', `${load.watts.toFixed(1)} W`], ['Of what’s possible', `${(share * 100).toFixed(0)}%`, share >= .98 ? 'good' : share < .5 ? 'bad' : undefined]]} />
    </TryIt>
    <Prose>
      <h2>A controller in the middle</h2>
      <p>You can’t change your load each time a cloud passes. And a battery pulls the panel down to its own voltage, around 12.8 V, which isn’t the sweet spot. A <strong>charge controller</strong> sits in between. It also stops the battery from being overcharged, and disconnects the load before the battery runs flat.</p>
      <p>The simple kind is called <strong>PWM</strong>, which just connects the panel to the battery and pulses it when it’s nearly full. The better kind is <strong>MPPT</strong>, for maximum power point tracking.</p>
    </Prose>
    <TryIt lesson={ID} first={3} title="Charge a battery" goals={[
      ['See how many watts MPPT adds in full sun.', link === 'mppt'],
      ['A camera needs 14 Wh a day. Pick the smallest panel that manages it in December.', month === 'dec' && watts === 20],
    ]}>
      <Choice label="Controller" value={link} options={[['direct', 'PWM'], ['mppt', 'MPPT']] as const} onChange={setLink} />
      <Metrics items={[['Reaches the battery from 20 W', `${(link === 'mppt' ? mppt : direct).toFixed(1)} W`, link === 'mppt' ? 'good' : undefined]]} />
      <div className="lab-controls">
        <Pick label="Month" value={month} options={MONTHS.map(([id, name]) => [id, name] as const)} onChange={setMonth} />
        <Pick label="Panel" value={watts} options={[[5, '5 W'], [10, '10 W'], [20, '20 W'], [50, '50 W']] as const} onChange={setWatts} />
      </div>
      <Metrics items={[['Full sun a day', `${hours} h`], ['Into the battery', `${daily.toFixed(0)} Wh a day`, daily >= 14 ? 'good' : 'bad'], ['The camera needs', '14 Wh a day']]} />
      <p className="lab-note">“Hours of full sun” squeezes a whole grey day into the hours of bright midday sun that would give the same energy. These are for Ireland and Britain.</p>
    </TryIt>
    <Prose>
      <h2>Design for December</h2>
      <p>A panel that’s five times too big in June may be only just enough at Christmas. Always work from the darkest month, then add a battery that lasts through several grey days in a row.</p>
      <ul>
        <li>Face it south in the northern hemisphere, and tilt it steeply for winter. Snow slides off too.</li>
        <li>Keep it out of all shade, even from a cable or a twig.</li>
        <li>Connect the battery to the controller first and the panel last. When you take it apart, go the other way.</li>
      </ul>
      <p className="tip">Small panels like these are safe to work with. A rooftop system runs at hundreds of volts DC and can’t be switched off while the sun shines, so that’s a job for a qualified installer.</p>
    </Prose>
  </Lesson>
}
