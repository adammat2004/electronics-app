import { useState } from 'react'
import Lesson from '../components/Lesson'
import { Metrics, Pick, Prose, Slide, Sort, Tick, TryIt } from '../components/LessonKit'
import { sorted, type SortCase } from '../content/sort'
import { averageCurrent } from '../sim/embedded'
import type { Question } from '../components/Quiz'

const ID = 'low-power'
const QUIZ: Question[] = [
  { text: 'What happens to delay(60000) in a battery project?', opts: ['The chip sleeps for a minute', 'The chip stays fully awake for a minute, doing nothing', 'The battery recharges'], right: 1, why: 'delay() counts time at full speed and full current. You need the chip’s sleep functions.' },
  { text: 'Your chip sleeps at 10 µA but the board still draws 5 mA. Where do you look?', opts: ['At the rest of the board', 'At the code', 'At the battery'], right: 0, why: 'A power LED, a USB chip, a regulator or a sensor is still running. Together they can use 500 times what the chip does.' },
  { text: 'What can wake a chip from deep sleep?', opts: ['Only a restart', 'A timer or a change on a pin', 'A line of code in loop()'], right: 1, why: 'The code is stopped, so something in the hardware has to do it.' },
]
const MODES = [['busy', 'delay()', 40], ['light', 'Light sleep', .8], ['deep', 'Deep sleep', .01]] as const
const WAKE: SortCase[] = [
  ['A thermometer that reports every 10 minutes', 'Timer', 'Nothing outside tells it when, so it sets its own alarm.'],
  ['A doorbell button', 'Pin', 'It can sleep for days. The press itself wakes it.'],
  ['A rain gauge whose bucket tips a switch', 'Pin', 'Wake, add one to the count, sleep again.'],
  ['A plant feeder that runs each morning', 'Timer', 'For the exact time of day, let a clock chip such as a DS3231 pull a pin.'],
]
const amps = (mA: number) => mA >= 1 ? `${mA.toFixed(1)} mA` : `${(mA * 1000).toFixed(0)} µA`
const days = (mA: number) => { const d = 2000 / mA / 24; return d > 730 ? `${(d / 365).toFixed(1)} years` : `${d.toFixed(0)} days` }

export default function LowPower() {
  const [mode, setMode] = useState<typeof MODES[number][0]>('busy')
  const [awake, setAwake] = useState(4)
  const [led, setLed] = useState(true)
  const [usb, setUsb] = useState(true)
  const [sensor, setSensor] = useState(true)
  const [wake, setWake] = useState<Record<number, string>>({})
  const chip = MODES.find(([id]) => id === mode)![2]
  const average = averageCurrent(40, awake, 600, chip)
  const leaks = (led ? 2 : 0) + (usb ? 9 : 0) + (sensor ? 1.5 : 0) + .015
  return <Lesson id={ID} goals={5} quiz={QUIZ} lead="You’ve seen that sleeping makes a battery last. This lesson is about how to do it: which kind of sleep, what wakes it up, and what on the board refuses to sleep at all.">
    <Prose>
      <h2>Awake briefly, asleep deeply</h2>
      <p>A sensor that reports every ten minutes only has work to do for a few seconds. What matters is the <strong>average current</strong>:</p>
      <p className="formula">(awake current × awake time + sleep current × sleep time) ÷ total time</p>
      <p>In <strong>light sleep</strong> the chip pauses and carries on where it stopped. In <strong>deep sleep</strong> it turns almost everything off, and usually starts again from <code className="code-inline">setup()</code>, with its variables gone.</p>
    </Prose>
    <TryIt lesson={ID} title="Ten minutes in the life of a sensor" goals={[
      ['Swap delay() for deep sleep. How much longer does the battery last?', mode === 'deep'],
      ['Shorten the time awake until the average is under 100 µA.', mode === 'deep' && average < .1],
    ]}>
      <div className="lab-controls">
        <Pick label="Between readings" value={mode} options={MODES.map(([id, name]) => [id, name] as const)} onChange={setMode} />
        <Slide label="Awake for each reading" value={awake} min={.5} max={10} step={.5} unit="s" onChange={setAwake} />
      </div>
      <Metrics items={[['Asleep', amps(chip)], ['Average', amps(average), average < .1 ? 'good' : average > 10 ? 'bad' : undefined], ['2,000 mAh lasts', days(average), average < .1 ? 'good' : undefined]]} />
      <p className="lab-note">It wakes every 10 minutes and draws 40 mA while awake. Real batteries also lose some charge by themselves, so anything over five years is optimistic.</p>
    </TryIt>
    <TryIt lesson={ID} first={2} title="What’s still awake?" goals={[
      ['The chip is in deep sleep, but the board isn’t. Get the whole board under 2 mA.', leaks < 2],
      ['Now get it under 50 µA.', leaks < .05],
    ]}>
      <div className="lab-controls">
        <Tick label="Power LED (2 mA)" checked={led} onChange={setLed} />
        <Tick label="USB chip and its regulator (9 mA)" checked={usb} onChange={setUsb} />
        <Tick label="Sensor powered all the time (1.5 mA)" checked={sensor} onChange={setSensor} />
      </div>
      <Metrics items={[['Chip, asleep', '10 µA'], ['Whole board, asleep', amps(leaks), leaks < .05 ? 'good' : leaks > 1 ? 'bad' : undefined], ['2,000 mAh lasts', days(leaks)]]} />
      <p className="lab-note">To lose the LED, desolder it. To lose the USB chip, use a bare module or a board made for batteries. To switch the sensor, power it from a pin or a MOSFET.</p>
    </TryIt>
    <TryIt lesson={ID} first={4} title="Who sets the alarm?" goals={[['Choose what wakes each device.', sorted(WAKE, wake)]]}>
      <Sort cases={WAKE} options={['Timer', 'Pin']} answers={wake} onAnswer={setWake} />
    </TryIt>
    <Prose>
      <h2>On an ESP32</h2>
      <pre className="http">{`esp_sleep_enable_timer_wakeup(600 * 1000000ULL); // 10 min, in µs\nesp_deep_sleep_start();                          // code stops here`}</pre>
      <p>Mark a variable <code className="code-inline">RTC_DATA_ATTR</code> and it survives deep sleep in a tiny corner of memory that stays on. An Uno can sleep too, but the rest of its board never drops much below 10 mA.</p>
      <p className="tip">Measure it. Put a multimeter in series on its mA range, and move to µA only once the board is asleep. The start-up current can blow the meter’s small fuse.</p>
    </Prose>
  </Lesson>
}
