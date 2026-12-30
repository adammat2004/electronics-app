import { useMemo } from 'react'
import Lab, { type Experiment } from './Lab'
import { useExperiment } from './useExperiment'
import Traces from '../components/Traces'
import { Choice, Metrics, Pick } from '../components/LessonKit'
import { schedule } from '../sim/embedded'

const INITIAL = { mode: 'loop' as 'loop' | 'tasks', p0: 1, p1: 2, p2: 3, p3: 4, screen: 200, draw: 'all', logs: 'chip', lock: 'plain', k0: 2048, k1: 2048, k2: 2048, k3: 2048 }
const NAMES = ['Safety', 'Heater', 'Screen', 'Logger'] as const
const USED = [300, 700, 2600, 3100], RAM = 10240
const LEVELS = [[1, '1 (lowest)'], [2, '2'], [3, '3'], [4, '4 (highest)']] as const
const STACKS = [[512, '512 bytes'], [1024, '1,024 bytes'], [2048, '2,048 bytes'], [4096, '4,096 bytes']] as const

export default function BusyOven() {
  const [s, change, reset] = useExperiment('busy-oven', INITIAL)
  const { mode, p0, p1, p2, p3, screen, draw, logs, lock } = s
  const r = useMemo(() => schedule([
    { name: NAMES[0], every: 50, run: 2, deadline: 10, priority: p0 },
    { name: NAMES[1], every: 100, run: 15, deadline: 50, priority: p1, bus: logs === 'card' ? 5 : 0 },
    { name: NAMES[2], every: screen, run: draw === 'all' ? 90 : 30, deadline: 200, priority: p2 },
    { name: NAMES[3], every: 1000, run: 60, deadline: 1000, priority: p3, offset: 85, bus: logs === 'card' ? 25 : 0 },
  ], mode, 4000, lock === 'inherit'), [mode, p0, p1, p2, p3, screen, draw, logs, lock])
  const [safety, heater, display, logger] = r.jobs
  const stacks = [s.k0, s.k1, s.k2, s.k3], stackTotal = stacks.reduce((a, b) => a + b)
  const unique = new Set([p0, p1, p2, p3]).size === 4
  const tasks = mode === 'loop' ? 'Everything still waits its turn in one loop. Switch to tasks.' : null
  const safe = tasks ?? (safety.late ? `The safety check can be ${safety.worst} ms late. Nothing should be able to hold it up.` : null)
  const heat = safe ?? (heater.late ? `The heater task can finish ${heater.worst} ms after it’s due, and its limit is 50 ms.` : null)
  const calm = heat ?? (!unique ? 'Give each task its own priority, so the order is never in doubt.' : display.late || logger.late ? `The ${display.late ? 'screen' : 'logger'} never catches up. The processor is asked for ${(r.load * 100).toFixed(0)}% of its time.` : null)
  const thin = stacks.findIndex((v, i) => v < USED[i] * 1.25)
  const steps: Experiment[] = [
    {
      title: 'The check that can’t wait',
      body: 'An oven has four jobs. The safety check cuts the heater if the oven overheats, and it must finish within 10 ms of when it’s due. In one big loop, it has to wait for whatever else is running.',
      task: 'Split the jobs into tasks and make sure the safety check is never late.',
      hint: 'Choose tasks, then give Safety priority 4.',
      error: safe,
      success: 'It now interrupts anything, even in the middle of drawing the screen.',
    },
    {
      title: 'Order the rest',
      body: 'The heater task measures the temperature and adjusts the power every 100 ms. If it’s irregular, the temperature swings. The screen only has to look smooth, and the logger has a whole second.',
      task: 'Give every task its own priority so that none of them is ever late.',
      hint: 'The shorter the deadline, the higher the priority: Safety, Heater, Screen, Logger.',
      error: calm,
      success: 'Rank by deadline, not by how much you care. It has been proved that no other fixed order does better.',
    },
    {
      title: 'Too much to do',
      body: 'The designer wants the screen redrawn 10 times a second. Drawing all of it takes 90 ms, so it would use 90% of the processor by itself. No order of priorities can fix that.',
      task: 'Redraw 10 times a second with the processor under 80% busy and nothing late.',
      hint: 'Only redraw the parts of the screen that changed.',
      error: screen > 100 ? 'Set the screen to 10 times a second.' : r.load > .8 ? `The processor is asked for ${(r.load * 100).toFixed(0)}% of its time. ${logger.late ? 'The logger never finishes.' : ''}` : calm,
      success: 'Priorities decide who suffers. Only doing less work means that nobody does.',
    },
    {
      title: 'The locked bus',
      body: 'Service engineers want the log on a memory card. The card shares its SPI bus with the temperature sensor, so only one task may use the bus at a time. Sometimes the logger holds it, gets interrupted by the screen, and the heater has to wait for both.',
      task: 'Log to the memory card without making the heater late.',
      hint: 'Use a mutex with priority inheritance. It lends the logger the heater’s priority until it lets go.',
      error: logs !== 'card' ? 'Move the log to the memory card.' : screen > 100 ? 'Keep the screen at 10 times a second.' : calm,
      success: 'This is called priority inversion. It kept resetting the Mars Pathfinder lander in 1997, and engineers fixed it from Earth by turning inheritance on.',
    },
    {
      title: 'Room to work',
      body: `Each task needs a stack of its own for its variables. ${RAM.toLocaleString('en')} bytes are free. Testing shows the most that each has ever used: Safety 300, Heater 700, Screen 2,600 and Logger 3,100 bytes.`,
      task: 'Give each task at least a quarter more than it has used, and fit them all in memory.',
      hint: '512, 1,024, 4,096 and 4,096 bytes.',
      error: calm ?? (logs !== 'card' ? 'Keep logging to the memory card.' : thin >= 0 ? `${NAMES[thin]} has used ${USED[thin].toLocaleString('en')} bytes. ${stacks[thin] < USED[thin] ? 'It would overflow and crash.' : 'That’s cutting it too fine.'}` : stackTotal > RAM ? `The stacks need ${stackTotal.toLocaleString('en')} bytes. Some tasks have far more than they use.` : null),
      success: 'Four jobs, one processor, and each one on time. The oven is ready to sell.',
    },
  ]
  return <Lab id="busy-oven" steps={steps} reset={reset} hardware={<>
    <p>Build the timing with LEDs, not with a real oven. You need an ESP32, three LEDs with 330 Ω resistors, a button and any small display.</p>
    <ol>
      <li>Let one LED stand for the heater. The button stands for “too hot” and must turn the LED off at once.</li>
      <li>Write each job as a FreeRTOS task with <code>xTaskCreatePinnedToCore</code>, all on core 1, so that they really share one processor.</li>
      <li>Use <code>vTaskDelayUntil</code> for jobs that repeat. Unlike a plain delay, it doesn’t drift.</li>
      <li>Set a pin high at the start of each task and low at the end. A logic analyser on those pins draws the same chart as this page.</li>
      <li>Call <code>uxTaskGetStackHighWaterMark(NULL)</code> in each task to see how much stack was never used.</li>
    </ol>
    <p>A real oven runs on mains and also has a thermal cut-out that works without any software. Leave those to qualified people.</p>
  </>}>
    <Traces rows={r.jobs.map((j, i) => ({ label: j.name, blocks: j.blocks.map(b => ({ ...b, tone: (['bad', 'good', 'on', 'dim'] as const)[i] })) }))} end={400} ticks={[[0, '0'], [100, '100'], [200, '200'], [300, '300'], [400, '400 ms']]} label={`Which job has the processor. ${r.jobs.map(j => `${j.name} takes up to ${j.worst} ms`).join(', ')}.`} />
    <div className="lab-controls">
      <Choice label="Structure" value={mode} options={[['loop', 'One loop'], ['tasks', 'Tasks']] as const} onChange={v => change({ mode: v })} />
      {NAMES.map((n, i) => <Pick key={n} label={`${n} priority`} value={[p0, p1, p2, p3][i]} options={LEVELS} onChange={v => change({ [`p${i}`]: v })} />)}
    </div>
    <div className="lab-controls">
      <Pick label="Redraw the screen" value={screen} options={[[200, '5 times a second'], [100, '10 times a second']]} onChange={v => change({ screen: v })} />
      <Pick label="Each time, draw" value={draw} options={[['all', 'Everything (90 ms)'], ['part', 'What changed (30 ms)']]} onChange={v => change({ draw: v })} />
      <Pick label="Log to" value={logs} options={[['chip', 'The chip’s own flash'], ['card', 'A memory card']]} onChange={v => change({ logs: v })} />
      <Pick label="Bus lock" value={lock} options={[['plain', 'Plain semaphore'], ['inherit', 'Mutex with inheritance']]} onChange={v => change({ lock: v })} />
    </div>
    <Metrics items={r.jobs.map(j => [`${j.name}, worst case`, `${j.worst} ms`, j.late ? 'bad' : 'good'])} />
    <div className="lab-controls">{NAMES.map((n, i) => <Pick key={n} label={`${n} stack`} value={stacks[i]} options={STACKS} onChange={v => change({ [`k${i}`]: v })} />)}</div>
    <Metrics items={[['Processor busy', `${(r.load * 100).toFixed(0)}%`, r.load > .8 ? 'bad' : 'good'], ['Stacks', `${stackTotal.toLocaleString('en')} of ${RAM.toLocaleString('en')} bytes`, stackTotal > RAM ? 'bad' : 'good']]} />
    <p className="lab-note">Safety takes 2 ms every 50, Heater 15 ms every 100 and Logger 60 ms every second. The limits are 10, 50, 200 and 1,000 ms.</p>
  </Lab>
}
