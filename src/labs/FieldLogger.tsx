import Lab, { type Experiment } from './Lab'
import { useExperiment } from './useExperiment'
import Traces from '../components/Traces'
import { Choice, Metrics, Outcomes, Pick, Tick } from '../components/LessonKit'

const INITIAL = { sleep: false, board: 'dev', sensorOff: false, every: 15, send: 15, store: 'ram', ring: false, watchdog: 0, feed: 'interrupt' }
const BATTERY = 14000, READ_S = 3, SEND_S = 8, SLOWEST = 20, FLASH = 10000, PAGES = 64

export default function FieldLogger() {
  const [s, change, reset] = useExperiment('field-logger', INITIAL)
  const readings = 1440 / s.every, uploads = 1440 / Math.max(s.send, s.every)
  // mAh a day for each part of the job.
  const awake = readings * 50 * READ_S / 3600, radio = uploads * 120 * SEND_S / 3600
  const rest = 24 * (s.sleep ? s.board === 'dev' ? 3 : .01 : 50), sensor = s.sensorOff ? 0 : 24 * 4
  const total = awake + radio + rest + sensor, days = BATTERY / total
  const wear = s.store === 'flash' ? FLASH * (s.ring ? PAGES : 1) / readings / 365 : Infinity
  const lost = s.store === 'ram' ? Math.max(s.send, s.every) : s.every
  const healthy = !s.watchdog || s.watchdog > SLOWEST
  const recovers = s.watchdog > 0 && s.feed === 'loop'
  const sleepy = !s.sleep ? 'The chip never sleeps. That alone uses 1.2 Ah a day.' : !s.sensorOff ? 'The level sensor draws 4 mA all day long.' : null
  const power = sleepy ?? (days < 730 ? `The battery lasts ${days.toFixed(0)} days. ${s.board === 'dev' ? 'The development board wastes 3 mA while the chip sleeps.' : radio > awake ? 'The radio is now the biggest user. Send less often.' : 'Read less often.'}` : null)
  const memory = s.store === 'ram' ? 'A power cut or a restart would lose everything since the last upload.' : wear < 5 ? `Writing to the same page wears it out in ${(wear * 365).toFixed(0)} days.` : null
  const dog = !s.watchdog ? 'Nothing would restart it if it froze.' : !healthy ? `An upload with a poor signal can take ${SLOWEST} seconds. This would restart it halfway, every time.` : s.watchdog > 60 ? 'Ten minutes is a long time to be stuck awake. It must restart within a minute.' : s.feed !== 'loop' ? 'The interrupt carries on when the program freezes, so the watchdog never finds out.' : null
  const steps: Experiment[] = [
    {
      title: 'Put it to sleep',
      body: 'A box on a bridge measures the height of a river and sends it by mobile network. The battery holds 14,000 mAh. The first version stays awake all day, and so does its sensor.',
      task: 'Use sleep and a switched sensor to get at least 100 days.',
      hint: 'Tick both boxes under Power.',
      error: sleepy ?? (days < 100 ? `It lasts ${days.toFixed(0)} days.` : null),
      success: 'Three seconds of work every 15 minutes is 0.3% of the day. The rest should cost almost nothing.',
    },
    {
      title: 'Two years without a visit',
      body: 'The bridge is an hour’s drive away. The council wants two years from one battery. Look at the daily figures and go after the biggest one first.',
      task: 'Reach 730 days. Keep a reading at least every 15 minutes, and send at least every 6 hours.',
      hint: 'Use a bare module, then send several readings in one upload.',
      error: s.every > 15 ? 'The council wants a reading at least every 15 minutes.' : s.send > 360 ? 'Nobody wants news of a flood a day late. Send at least every 6 hours.' : power,
      success: 'Starting the radio is the expensive part. One upload carries four readings almost as cheaply as one.',
    },
    {
      title: 'Don’t lose a reading',
      body: `Readings now wait hours for the next upload. If the chip restarts in the meantime, anything in RAM is gone. Flash keeps it, but each page survives about ${FLASH.toLocaleString('en')} writes.`,
      task: 'Keep every reading through a restart, in a memory that lasts at least 5 years.',
      hint: `Save to flash and spread the writes over ${PAGES} pages.`,
      error: power ?? memory,
      success: `Each page is now written ${PAGES} times less often. That’s wear levelling.`,
    },
    {
      title: 'When it freezes',
      body: `Modems sometimes stop answering. A healthy reading takes ${READ_S} seconds and an upload usually ${SEND_S}, but with a weak signal it can take ${SLOWEST}.`,
      task: 'Set up a watchdog that restarts a frozen program within a minute and never interrupts a healthy one.',
      hint: '30 seconds, reset at the end of each job.',
      error: power ?? memory ?? dog,
      success: 'After a restart it finds its saved readings in flash and carries on. The two fixes need each other.',
    },
    {
      title: 'Flood season',
      body: 'Last winter the river rose two metres in three hours. Now the council wants a reading every 5 minutes, and news of it at least once an hour. The battery stays the same.',
      task: 'Meet the new brief: every 5 minutes, sent hourly or sooner, still two years, with everything else in place.',
      hint: 'Every 5 minutes with an upload every hour just fits.',
      error: s.every > 5 ? 'Read the level every 5 minutes.' : s.send > 60 ? 'Send at least once an hour.' : power ?? memory ?? dog,
      success: 'Two years of flood warnings from one battery, with nobody visiting. That’s what embedded engineers are paid for.',
    },
  ]
  const span = 60, reads = Array.from({ length: Math.ceil(span / s.every) }, (_, i) => i * s.every)
  return <Lab id="field-logger" steps={steps} reset={reset} hardware={<>
    <p>You can build a garden version with an ESP32 module, a waterproof distance sensor such as the JSN-SR04T and Wi-Fi instead of a mobile modem.</p>
    <ol>
      <li>Power the sensor through a MOSFET, so a pin can switch it off. Give it a moment to settle before you read it.</li>
      <li>Wake with a timer, read, store the reading, then go back to deep sleep. Count readings in a variable marked <code>RTC_DATA_ATTR</code>.</li>
      <li>Save to flash with LittleFS, which spreads the wear for you.</li>
      <li>Every twelfth reading, connect and send everything that hasn’t been sent. Only delete it once the server has confirmed.</li>
      <li>Set the task watchdog to 30 seconds. Unplug your router during an upload to test it.</li>
      <li>Measure the sleeping current with a multimeter before you leave it anywhere.</li>
    </ol>
    <p>Test it in a bucket. Don’t work near a river in flood or lean over water alone.</p>
  </>}>
    <Traces rows={[{ label: 'Read', blocks: reads.map(t => ({ from: t, to: t + .7, tone: 'good' as const })) }, { label: 'Send', blocks: reads.filter(t => t % Math.max(s.send, s.every) === 0).map(t => ({ from: t + .7, to: t + 2 })) }, { label: s.sleep ? 'Asleep' : 'Awake', blocks: [{ from: 0, to: span, tone: s.sleep ? 'dim' : 'bad' }] }]} end={span} ticks={[[0, '0'], [15, '15'], [30, '30'], [45, '45'], [60, '60 min']]} label={`One hour: a reading every ${s.every} minutes and an upload every ${Math.max(s.send, s.every)} minutes.`} />
    <div className="lab-controls">
      <Tick label="Deep sleep between readings" checked={s.sleep} onChange={v => change({ sleep: v })} />
      <Tick label="Switch the sensor off between readings" checked={s.sensorOff} onChange={v => change({ sensorOff: v })} />
      <Pick label="Board" value={s.board} options={[['dev', 'Development board'], ['bare', 'Bare module']]} onChange={v => change({ board: v })} />
      <Pick label="Read every" value={s.every} options={[[5, '5 minutes'], [15, '15 minutes'], [60, '1 hour']]} onChange={v => change({ every: v })} />
      <Pick label="Send every" value={s.send} options={[[5, '5 minutes'], [15, '15 minutes'], [60, '1 hour'], [360, '6 hours'], [1440, '24 hours']]} onChange={v => change({ send: v })} />
    </div>
    <div className="lab-controls">
      <Pick label="Keep readings in" value={s.store} options={[['ram', 'RAM'], ['flash', 'Flash']]} onChange={v => change({ store: v })} />
      <Tick label={`Spread flash writes over ${PAGES} pages`} checked={s.ring} onChange={v => change({ ring: v })} />
      <Pick label="Watchdog" value={s.watchdog} options={[[0, 'Off'], [8, '8 seconds'], [30, '30 seconds'], [600, '10 minutes']]} onChange={v => change({ watchdog: v })} />
      <Choice label="Reset the watchdog from" value={s.feed} options={[['interrupt', 'A timer interrupt'], ['loop', 'The end of each job']]} onChange={v => change({ feed: v })} />
    </div>
    <Metrics items={[['Battery lasts', `${days.toFixed(0)} days`, days >= 730 ? 'good' : 'bad'], ['Reading', `${awake.toFixed(1)} mAh/day`], ['Radio', `${radio.toFixed(1)} mAh/day`], ['Between readings', `${(rest + sensor).toFixed(1)} mAh/day`, rest + sensor > 10 ? 'bad' : 'good']]} />
    <Outcomes items={[
      ['Restart:', lost > s.every || s.store === 'ram' ? `loses up to ${lost >= 60 ? `${lost / 60} hours` : `${lost} minutes`} of readings` : 'loses nothing that was stored', s.store === 'flash'],
      ['Flash:', s.store === 'ram' ? 'not used' : `worn out in ${wear < 1 ? `${(wear * 365).toFixed(0)} days` : `${wear.toFixed(0)} years`}`, wear >= 5],
      ['Freeze:', !healthy ? 'healthy uploads get cut off' : recovers ? `back within ${s.watchdog} seconds` : 'stuck until someone visits', healthy && recovers],
    ]} />
  </Lab>
}
