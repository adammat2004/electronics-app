import Lab, { type Experiment } from './Lab'
import { useExperiment } from './useExperiment'
import Plot from '../components/Plot'
import { Metrics, Pick, Tick } from '../components/LessonKit'
import { december } from '../sim/field'

const INITIAL = { brain: 60, tilt: 0, panel: 10, battery: 'lead7', mppt: false, shade: false }
const BATTERIES = {
  lead7: ['Lead-acid, 12 V 7 Ah', 84, .5, 20], lead12: ['Lead-acid, 12 V 12 Ah', 144, .5, 32],
  lead24: ['Lead-acid, 12 V 24 Ah', 288, .5, 60], iron6: ['LiFePO4, 12.8 V 6 Ah', 77, .9, 45],
} as const
const PANELS: Record<number, number> = { 10: 15, 20: 22, 30: 28, 50: 40, 100: 75 }
const SENSORS = 2.4, RESERVE = 15, BUDGET = 90

export default function SolarStation() {
  const [s, change, reset] = useExperiment('solar-station', INITIAL)
  const [, size, depth, price] = BATTERIES[s.battery as keyof typeof BATTERIES]
  const load = s.brain + SENSORS, usable = size * depth
  const r = december({ panel: s.panel, tilt: s.tilt, mppt: s.mppt, shade: s.shade, usable, load })
  const cost = PANELS[s.panel] + price + (s.mppt ? 30 : 10)
  const light = s.brain === 1.5 ? 'Waking every 10 minutes saves a lot, but the brief asks for live readings every minute.' : load > 15 ? `It uses ${load.toFixed(1)} Wh a day. Most of that keeps a whole Linux computer running.` : null
  const angle = light ?? (s.tilt !== 65 ? s.tilt === 0 ? 'Lying flat, it catches half of what it could in winter, and all of the snow.' : 'There’s a better angle for a sun that never gets above 14°.' : null)
  const enough = angle ?? (r.harvest < 1.5 * load ? `The panel brings in ${r.harvest.toFixed(1)} Wh on an average day. Aim for at least ${(1.5 * load).toFixed(1)}, so the battery can recover.` : null)
  const through = enough ?? (r.off ? `The battery is flat on ${r.off} ${r.off === 1 ? 'day' : 'days'} in the dark week.` : r.lowest < RESERVE ? `It gets down to ${r.lowest.toFixed(0)} Wh. Keep at least ${RESERVE} in reserve for a worse year.` : null)
  const steps: Experiment[] = [
    {
      title: 'Use less first',
      body: 'A school wants a weather station on a hill, with live readings every minute all through December. The first design uses a Raspberry Pi that runs day and night on 60 Wh a day. The sensors take another 2.4.',
      task: 'Get the whole station under 15 Wh a day. It still has to report every minute.',
      hint: 'An ESP32 that stays connected to Wi-Fi uses about 12 Wh a day.',
      error: light,
      success: 'Each watt-hour you don’t use is one you don’t have to collect, store and carry up a hill.',
    },
    {
      title: 'Aim for the winter sun',
      body: 'The station stands about 53° north. At midday in December the sun is only 14° above the horizon there. The panel faces south.',
      task: 'Choose the tilt that collects the most in December.',
      hint: 'The low sun should hit it squarely. 65° also lets snow slide off.',
      error: angle,
      success: 'In June this angle loses a little, and in June you have plenty to spare.',
    },
    {
      title: 'Size the panel',
      body: 'Breaking even isn’t enough. After a dark spell, the panel has to run the station and refill the battery as well.',
      task: 'Bring in at least one and a half times the daily need, averaged over December.',
      hint: 'Try 30 W.',
      error: enough,
      success: 'A 30 W panel for a station that uses 0.6 W on average. That’s what designing for December means.',
    },
    {
      title: 'Survive the dark week',
      body: 'Look at the middle of the month. For five days there’s hardly any light. A lead-acid battery wears out quickly if you use more than half of it. Lithium iron phosphate (LiFePO4) gives up 90%.',
      task: `Choose a battery so that the station never stops and always keeps ${RESERVE} Wh in reserve.`,
      hint: 'Look at usable energy, not at the number on the label.',
      error: through,
      success: 'A tip for hills: a LiFePO4 battery mustn’t be charged below 0 °C. Lead-acid can be, which is why it’s still common outdoors.',
    },
    {
      title: 'The tree next door',
      body: 'On site you discover a tree that shades the panel in the afternoon and takes a third of the light. The school has €90 for the panel, battery and controller.',
      task: `With the shade, meet every target for €${BUDGET} or less.`,
      hint: 'Compare the price of a bigger panel with that of an MPPT controller.',
      error: !s.shade ? 'Turn on the shade.' : through ?? (cost > BUDGET ? `It works, but costs €${cost}.` : null),
      success: 'On a small system, a bigger panel is often cheaper than a cleverer controller. With hundreds of watts it’s the other way round.',
    },
  ]
  return <Lab id="solar-station" steps={steps} reset={reset} hardware={<>
    <p>You need a 12 V panel of 20 to 50 W, a small charge controller, a 12 V lead-acid battery, a buck converter to 5 V and your ESP32.</p>
    <ol>
      <li>Put a 5 A fuse right at the battery’s positive terminal. Even a small battery can melt a wire.</li>
      <li>Connect the battery to the controller first. Then the load. Then the panel, covered with a cloth while you wire it.</li>
      <li>Set the buck converter to 5.0 V with a multimeter before you connect the ESP32.</li>
      <li>Measure the battery’s voltage through a divider and send it with the weather data. You’ll see a flat battery coming days ahead.</li>
      <li>Use a weatherproof box with a small vent at the bottom. Lead-acid batteries can give off hydrogen, so never seal one in.</li>
    </ol>
  </>}>
    <Plot x={[1, 31]} y={[0, Math.max(80, Math.ceil(usable / 40) * 40)]} xTicks={[[1, '1'], [8, '8'], [15, '15'], [22, '22'], [31, '31 Dec']]} yTicks={[[0, '0'], [40, '40'], [80, '80 Wh']]} label={`Energy left in the battery each evening in December. The lowest is ${r.lowest.toFixed(0)} watt-hours. The station is off on ${r.off} days.`}
      lines={[{ label: 'Usable energy left', color: r.off ? '#ff8a7a' : '#50efc7', points: r.days.map((v, i) => [i + 1, v]) }]}>
      {(sx, sy) => <path d={`M${sx(1)} ${sy(RESERVE)}H${sx(31)}`} stroke="#fbbe68" strokeWidth="2" strokeDasharray="6 5" />}
    </Plot>
    <div className="lab-controls">
      <Pick label="Computer" value={s.brain} options={[[60, 'Raspberry Pi, always on'], [12, 'ESP32, always connected'], [1.5, 'ESP32, wakes every 10 min']]} onChange={v => change({ brain: v })} />
      <Pick label="Panel tilt" value={s.tilt} options={[[0, 'Flat'], [35, '35°'], [65, '65°'], [90, 'Upright']]} onChange={v => change({ tilt: v })} />
      <Pick label="Panel" value={s.panel} options={Object.entries(PANELS).map(([w, eur]) => [Number(w), `${w} W, €${eur}`] as const)} onChange={v => change({ panel: v })} />
      <Pick label="Battery" value={s.battery} options={Object.entries(BATTERIES).map(([id, [name, , , eur]]) => [id, `${name}, €${eur}`] as const)} onChange={v => change({ battery: v })} />
      <Pick label="Charge controller" value={s.mppt ? 1 : 0} options={[[0, 'PWM, €10'], [1, 'MPPT, €30']]} onChange={v => change({ mppt: !!v })} />
      <Tick label="Tree shades the panel" checked={s.shade} onChange={v => change({ shade: v })} />
    </div>
    <Metrics items={[['Needs', `${load.toFixed(1)} Wh/day`, light ? 'bad' : 'good'], ['Panel brings', `${r.harvest.toFixed(1)} Wh/day`, r.harvest >= 1.5 * load ? 'good' : 'bad'], ['Usable battery', `${usable.toFixed(0)} Wh`], ['Lowest point', `${r.lowest.toFixed(0)} Wh`, r.lowest >= RESERVE ? 'good' : 'bad'], ['Days off', String(r.off), r.off ? 'bad' : 'good'], ['Cost', `€${cost}`, cost <= BUDGET ? 'good' : undefined]]} />
    <p className="lab-note">The daily light is a made-up but typical Irish December, with a dark week in the middle.</p>
  </Lab>
}
