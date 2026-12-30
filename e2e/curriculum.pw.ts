import { expect, test, type Page } from '@playwright/test'
import { button, check, completeLesson, fill, finish, next, nextTask, pick, slide, solve, sortAll, tick, type } from './helpers'

test.describe.configure({ mode: 'parallel' })

const times = async (page: Page, name: string, n: number) => { for (let i = 0; i < n; i++) await button(page, name).click() }
/** Set a lookup table’s answers from a string of 0s and 1s. */
async function table(page: Page, name: string, answers: string) {
  const cells = page.locator('table.lut', { has: page.locator('caption', { hasText: new RegExp(`^${name}$`) }) }).getByRole('button')
  await expect(cells).toHaveCount(answers.length)
  for (const [i, v] of [...answers].entries()) if (await cells.nth(i).textContent() !== v) await cells.nth(i).click()
}

const LESSONS: Record<string, (page: Page) => Promise<void>> = {
  'command-line': async page => {
    await type(page, 'ls', 'cat notes.txt', 'cd logs')
    await nextTask(page)
    await type(page, 'mkdir backup', 'cp logs/tuesday.log backup', 'grep ERROR logs/tuesday.log | wc -l')
  },
  'remote-access': async page => {
    await pick(page, 'User', 'pi')
    await pick(page, 'Computer', 'greenhouse.local')
    await button(page, 'Connect').click()
    await pick(page, 'User', 'greenhouse')
    await button(page, 'Connect').click()
    await nextTask(page)
    await slide(page, 'Random small letters', '14')
    await pick(page, 'Log in with', 'key')
    await nextTask(page)
    await sortAll(page)
  },
  'linux-services': async page => {
    await pick(page, 'Start the script with', 'terminal')
    await pick(page, 'Start the script with', 'restart')
    await nextTask(page)
    await pick(page, 'After', 'network')
    await pick(page, 'ExecStart', 'full')
    await pick(page, 'Restart', 'always')
  },
  'data-storage': async page => {
    await pick(page, 'WHERE', 'temp > 30')
    await pick(page, 'ORDER BY', 'temp DESC')
    await pick(page, 'WHERE', '')
    await pick(page, 'SELECT', 'AVG(temp)')
    await nextTask(page)
    await slide(page, 'Save together', '1')
    await slide(page, 'Take a reading every', '5')
    await slide(page, 'Take a reading every', '10')
    await slide(page, 'Save together', '40')
  },
  'ip-addresses': async page => {
    await slide(page, 'Third number', '1')
    await slide(page, 'Last number', '10')
    for (const [net, last] of [['0', '7'], ['1', '7']]) {
      await slide(page, 'Third number', net)
      await slide(page, 'Last number', last)
    }
    const phone = (await page.locator('.split-main').textContent())!.match(/192\.168\.(\d+)\.(\d+)/g)!
    for (const address of new Set(phone)) {
      const [, , net, last] = address.split('.')
      if (Number(net) > 3 || Number(last) > 60 || Number(last) < 1) continue
      await slide(page, 'Third number', net)
      await slide(page, 'Last number', last)
    }
    await slide(page, 'Third number', '0')
    await slide(page, 'Last number', '20')
    for (const prefix of ['22', '23', '16']) if (await page.getByRole('combobox', { name: 'Prefix' }).locator(`option[value="${prefix}"]`).count()) await pick(page, 'Prefix', prefix)
    await nextTask(page)
    await pick(page, 'Network size', '26')
    await nextTask(page)
    await sortAll(page)
  },
  'tcp-udp': async page => {
    await slide(page, 'Packets lost', '30')
    await button(page, 'TCP').click()
    await slide(page, 'Packets lost', '60')
    await nextTask(page)
    await sortAll(page)
  },
  mqtt: async page => {
    await fill(page, 'Your phone subscribes to', 'home/kitchen/temperature')
    await fill(page, 'Your phone subscribes to', 'home/+/temperature')
    await fill(page, 'Your phone subscribes to', 'home/#')
    await nextTask(page)
    await tick(page, 'Lamp sends its state with retain')
    await tick(page, 'Sensor leaves a last will: “offline”')
  },
  'device-security': async page => {
    await tick(page, 'Set a unique password')
    await tick(page, 'Encrypt with TLS')
    await tick(page, 'Update automatically')
    await tick(page, 'Open port 80 on the router', false)
    await nextTask(page)
    await sortAll(page)
  },
  'bluetooth-le': async page => {
    await slide(page, 'Gap between adverts', '100')
    await slide(page, 'Gap between adverts', '1500')
    await nextTask(page)
    await button(page, 'Read it every 12 s').click()
    await button(page, 'Subscribe to notifications').click()
  },
  lora: async page => {
    for (const sf of ['8', '9', '10', '11', '12']) await slide(page, 'Spreading factor', sf)
    for (let gap = 2; gap < 8; gap++) await slide(page, 'Send every', String(gap))
    await nextTask(page)
    await sortAll(page)
  },
  'machine-learning': async page => {
    await slide(page, 'Strength', '8')
    await slide(page, 'Turns per second', '5')
    await button(page, 'Shake').click()
    await nextTask(page)
    const features = page.getByRole('combobox', { name: 'Features' })
    const others = (await features.locator('option').evaluateAll(o => o.map(v => (v as HTMLOptionElement).value))).filter(v => v !== 'hr')
    await pick(page, 'Features', 'hr')
    await slide(page, 'Examples of each', '1')
    await slide(page, 'Examples of each', '20')
    await slide(page, 'Examples of each', '1')
    for (const v of others) await pick(page, 'Features', v)
    await nextTask(page)
    await button(page, 'Count coughs in a bedroom').click()
  },
  'training-data': async page => {
    for (const k of ['1', '59', '5']) await pick(page, 'Neighbours that vote (k)', k)
    await nextTask(page)
    await button(page, 'Five different people').click()
    await nextTask(page)
    await sortAll(page)
  },
  'neural-networks': async page => {
    await slide(page, 'Motion weight', '3')
    await slide(page, 'Dark weight', '3')
    await slide(page, 'Bias', '-5')
    await slide(page, 'Bias', '-2')
    await nextTask(page)
    await pick(page, 'Hidden neurons', '0')
    await slide(page, 'Training rounds', '1000')
    await pick(page, 'Hidden neurons', '4')
    await slide(page, 'Training rounds', '2000')
  },
  'tiny-models': async page => {
    await slide(page, 'Bits per number', '2')
    await slide(page, 'Bits per number', '7')
    await nextTask(page)
    await pick(page, 'Board', 'esp32')
    await pick(page, 'Hidden neurons', '256')
    await button(page, '32-bit float').click()
    await button(page, '8-bit integer').click()
    await pick(page, 'Board', 'uno')
    await pick(page, 'Hidden neurons', '16')
  },
  'edge-or-cloud': async page => {
    await tick(page, 'Internet is down')
    await button(page, 'Device').click()
    await tick(page, 'Internet is down', false)
    await button(page, 'Device first, then cloud').click()
    await nextTask(page)
    await sortAll(page)
  },
  'image-recognition': async page => {
    await pick(page, 'Picture', 'box')
    await pick(page, 'Kernel', 'blur')
    await pick(page, 'Kernel', 'upright')
    await pick(page, 'Picture', 'stripes')
    await nextTask(page)
    await pick(page, 'Picture', 'stripes')
    await slide(page, 'Move right', '3')
  },
  uart: async page => {
    await button(page, 'Bit worth 8').click()
    await button(page, 'Bit worth 64').click()
    await nextTask(page)
    for (const v of ['3', '7']) await slide(page, 'Receiver’s clock', v)
  },
  'saved-settings': async page => {
    await tick(page, 'Cut the power, then restore it')
    await button(page, 'EEPROM').click()
    await button(page, '5 s after the last change').click()
    await nextTask(page)
    await tick(page, 'Use a new, blank chip')
    await tick(page, 'Check for a marker before trusting the data')
    await nextTask(page)
    await sortAll(page)
  },
  watchdogs: async page => {
    await tick(page, 'Freeze the program at 20 s')
    await tick(page, 'Freeze the program at 20 s', false)
    await pick(page, 'Watchdog timeout', '2')
    await tick(page, 'Freeze the program at 20 s')
    await pick(page, 'Watchdog timeout', '4')
    await button(page, 'A timer interrupt').click()
  },
  'low-power': async page => {
    await pick(page, 'Between readings', 'deep')
    await slide(page, 'Awake for each reading', '1')
    await nextTask(page)
    await tick(page, 'Power LED (2 mA)', false)
    await tick(page, 'USB chip and its regulator (9 mA)', false)
    await tick(page, 'Sensor powered all the time (1.5 mA)', false)
    await nextTask(page)
    await sortAll(page)
  },
  rtos: async page => {
    await button(page, 'RTOS tasks').click()
    await button(page, 'Bumper').click()
    await nextTask(page)
    await sortAll(page)
  },
  fpgas: async page => {
    for (const bits of ['00000001', '00010111', '01101001']) await table(page, 'Output', bits)
    await nextTask(page)
    await sortAll(page)
  },
  'can-bus': async page => {
    await tick(page, 'Radio, 0x3D8')
    await tick(page, 'Engine, 0x1A0')
    await pick(page, 'Brake message ID', '164')
    await nextTask(page)
    await slide(page, 'Noise from the engine', '1')
    await button(page, 'The difference').click()
  },
  sampling: async page => {
    await slide(page, 'Sample rate', '40')
    await slide(page, 'Real wave', '9')
    await slide(page, 'Sample rate', '10')
    await slide(page, 'Sample rate', '50')
    await nextTask(page)
    await pick(page, 'ADC', 'esp')
  },
  'digital-filters': async page => {
    await pick(page, 'Filter', 'mean')
    await slide(page, 'Readings used', '25')
    await tick(page, 'Add wild readings')
    await pick(page, 'Filter', 'median')
    await slide(page, 'Readings used', '5')
    await nextTask(page)
    await solve(page)
  },
  'audio-amps': async page => {
    await slide(page, 'Gain', '10')
    await pick(page, 'Supply', '12')
    await pick(page, 'Speaker', '4')
    await nextTask(page)
    await pick(page, 'Power', '10')
    await pick(page, 'Listener at', '4')
    await pick(page, 'Power', '20')
    await nextTask(page)
    await sortAll(page)
  },
  modulation: async page => {
    await button(page, 'Strength (ASK)').click()
    await slide(page, 'Signal strength', '40')
    await button(page, 'Frequency (FSK)').click()
    await nextTask(page)
    await pick(page, 'Bits per symbol', '8')
    await slide(page, 'Noise', '10')
    await pick(page, 'Bits per symbol', '4')
  },
  antennas: async page => {
    await slide(page, 'Wire length', '82')
    await pick(page, 'Radio', '433')
    await slide(page, 'Wire length', '164')
    await nextTask(page)
    await slide(page, 'Distance', '2')
    await slide(page, 'Distance', '10')
    await pick(page, 'Frequency', '433')
    await slide(page, 'Power', '14')
    await pick(page, 'Receiving antenna', '15')
    await pick(page, 'Frequency', '2400')
  },
  'wheel-encoders': async page => {
    await times(page, 'Turn forwards ▶', 6)
    await times(page, '◀ Turn back', 6)
    await nextTask(page)
    await fill(page, 'Ticks to count', '1763')
    await pick(page, 'Wheel diameter', '62')
    await fill(page, 'Ticks to count', '1848')
  },
  'motion-sensors': async page => {
    await slide(page, 'Tilt', '30')
    await slide(page, 'Tilt', '90')
    await nextTask(page)
    for (const v of ['0', '10', '4']) await slide(page, 'Trust in the gyro', v)
  },
  'brushless-motors': async page => {
    const round = ['A to B', 'A to C', 'B to C', 'B to A', 'C to A', 'C to B']
    for (let i = 1; i <= 6; i++) await button(page, round[i % 6]).click()
    for (let i = 5; i >= 0; i--) await button(page, round[i]).click()
    await nextTask(page)
    await pick(page, 'Motor', '2300')
    await pick(page, 'Battery', '4')
    await pick(page, 'Motor', '920')
    await pick(page, 'Battery', '3')
  },
  gps: async page => {
    await pick(page, 'Satellites heard', '2')
    await slide(page, 'Cross, left to right', '7')
    await slide(page, 'Cross, up and down', '18.5')
    await pick(page, 'Satellites heard', '3')
    await slide(page, 'Cross, left to right', '9')
    await slide(page, 'Cross, up and down', '5')
    await nextTask(page)
    await slide(page, 'Clock correction', '3')
    await nextTask(page)
    await sortAll(page)
  },
  'solar-power': async page => {
    await slide(page, 'Load', '16')
    await slide(page, 'Sun', '20')
    await slide(page, 'Load', '75')
    await nextTask(page)
    await button(page, 'MPPT').click()
    await pick(page, 'Month', 'dec')
    await pick(page, 'Panel', '20')
  },
  'electrical-noise': async page => {
    await slide(page, 'Motor current', '3')
    await button(page, 'One each').click()
    await nextTask(page)
    await slide(page, 'Distance from the motor wires', '10')
    await slide(page, 'Distance from the motor wires', '1')
    await slide(page, 'Area between the two wires', '2')
    await slide(page, 'Area between the two wires', '40')
    await tick(page, 'Twist the pair')
    await nextTask(page)
    await sortAll(page)
  },
}
for (const [id, run] of Object.entries(LESSONS)) test(`complete the ${id} lesson`, ({ page }) => completeLesson(page, id, run))

/** One entry for each step. The check must fail before each step’s changes and pass after them. */
const LABS: Record<string, ((page: Page) => Promise<unknown>)[]> = {
  'pi-server': [
    page => type(page, 'cd greenhouse', 'cat logger.py'),
    page => type(page, 'python3 logger.py', 'mkdir data', 'python3 logger.py'),
    page => type(page, 'sudo cp greenhouse.service /etc/systemd/system', 'sudo systemctl start greenhouse'),
    page => type(page, 'sudo systemctl enable greenhouse', 'sudo reboot', 'systemctl status greenhouse'),
    page => type(page, 'cd greenhouse', 'sqlite3 data/readings.db "SELECT COUNT(*) FROM readings WHERE temp > 30"'),
  ],
  'home-network': [
    page => slide(page, 'Sensor’s third number', '1'),
    page => slide(page, 'Sensor’s last number', '50'),
    page => pick(page, 'Phone’s Wi-Fi', 'main'),
    page => pick(page, 'Port in the browser', '8080'),
    async page => { await pick(page, 'Phone is', 'away'); await pick(page, 'Way in from outside', 'vpn') },
  ],
  'smart-home': [
    page => fill(page, 'Phone subscribes to', 'home/+/temperature'),
    page => fill(page, 'Lamp button publishes to', 'home/hall/lamp/set'),
    page => tick(page, 'Lamp state: retain'),
    page => tick(page, 'Garden sensor: last will'),
    async page => { await tick(page, 'Use TLS'); await fill(page, 'Garden sensor may publish to', 'home/garden/#') },
  ],
  'farm-network': [
    page => pick(page, 'Cow tags', 'ble'),
    page => pick(page, 'Yard camera', 'wifi'),
    async page => {
      await pick(page, 'Soil sensors', 'lora')
      await slide(page, 'Spreading factor', '12')
    },
    page => slide(page, 'Send every', '45'),
    async page => { await pick(page, 'Gateway mast', '15'); await slide(page, 'Spreading factor', '10'); await slide(page, 'Send every', '15') },
  ],
  'gesture-wand': [
    async page => { await pick(page, 'Features', 'sr'); await slide(page, 'Examples of each', '20') },
    async page => { await pick(page, 'Tested on', 'everyone'); await pick(page, 'Recorded by', 'everyone') },
    page => tick(page, 'Also record ordinary movement'),
    async page => { await pick(page, 'Neighbours that vote', '3'); await slide(page, 'Votes needed', '3'); await slide(page, 'Examples of each', '40') },
    page => slide(page, 'Examples of each', '20'),
  ],
  'sound-spotter': [
    async page => { await pick(page, 'Pitch bands', '16'); await pick(page, 'Hidden neurons', '32') },
    page => pick(page, 'Weights stored as', '8'),
    page => slide(page, 'Threshold', '70'),
    page => pick(page, 'Decide in', 'device'),
    page => pick(page, 'Run every', '250'),
  ],
  'sorting-camera': [
    page => tick(page, 'Turn the examples to random angles'),
    async page => { await pick(page, 'Light on the belt', '0.45'); await tick(page, 'Stretch the brightness') },
    async page => { await pick(page, 'Picture size', '16'); await slide(page, 'Minimum confidence', '68') },
    page => pick(page, 'Store each pixel as', '1'),
    page => pick(page, 'Light on the belt', '1'),
  ],
  'field-logger': [
    async page => { await tick(page, 'Deep sleep between readings'); await tick(page, 'Switch the sensor off between readings') },
    async page => { await pick(page, 'Board', 'bare'); await pick(page, 'Send every', '60') },
    async page => { await pick(page, 'Keep readings in', 'flash'); await tick(page, 'Spread flash writes over 64 pages') },
    async page => { await pick(page, 'Watchdog', '30'); await button(page, 'The end of each job').click() },
    page => pick(page, 'Read every', '5'),
  ],
  'busy-oven': [
    async page => { await button(page, 'Tasks').click(); await pick(page, 'Safety priority', '4'); await pick(page, 'Logger priority', '2') },
    async page => { await pick(page, 'Heater priority', '3'); await pick(page, 'Screen priority', '2'); await pick(page, 'Logger priority', '1') },
    async page => { await pick(page, 'Redraw the screen', '100'); await pick(page, 'Each time, draw', 'part') },
    async page => { await pick(page, 'Log to', 'card'); await pick(page, 'Bus lock', 'inherit') },
    async page => { for (const [name, size] of [['Safety', '512'], ['Heater', '1024'], ['Screen', '4096'], ['Logger', '4096']]) await pick(page, `${name} stack`, size) },
  ],
  'chip-designer': [
    async page => { await table(page, 'Next S1', '0110'); await table(page, 'Next S0', '1010') },
    async page => { await table(page, 'Red', '1000'); await table(page, 'Green', '0110'); await table(page, 'Amber', '0001') },
    page => slide(page, 'Clock divider', '17'),
    async page => { await tick(page, 'Connect the button'); await table(page, 'Next S0', '10001010') },
    async page => { await tick(page, 'Remember the press'); await table(page, 'Next Saved', '00101111') },
  ],
  'car-network': [
    page => pick(page, '120 Ω resistors on the bus', '2'),
    async page => { await slide(page, 'Car speed', '55'); await pick(page, 'Speed message', '548') },
    async page => { await pick(page, 'Speed is in bytes', '2'); await pick(page, 'Multiply by', '0.01') },
    async page => { await tick(page, 'Brake pedal'); await pick(page, 'Brake message', '164'); await pick(page, 'Brake bit', '1') },
    async page => { await pick(page, 'Parking sensor ID', '1200'); await pick(page, 'Bytes', '2'); await pick(page, 'Messages a second', '20') },
  ],
  'speaker-amp': [
    async page => { await pick(page, 'Battery', '3'); await pick(page, 'Speaker resistance', '4') },
    page => slide(page, 'Gain', '10'),
    page => pick(page, 'Amplifier', 'd'),
    page => pick(page, 'Tweeter capacitor', '15'),
    page => pick(page, 'Speaker', 'large'),
  ],
  'radio-link': [
    page => slide(page, 'Antenna wire', '82'),
    async page => { await slide(page, 'Pole at the station', '9'); await slide(page, 'Pole at the farm', '12') },
    page => pick(page, 'Data rate', '1.2'),
    async page => { await tick(page, 'Leaves on the trees'); await pick(page, 'Farm’s antenna', '12') },
    page => pick(page, 'Data rate', '4.8'),
  ],
  'straight-line': [
    page => pick(page, 'Wheel size in the code', '65'),
    page => slide(page, 'P', '1'),
    page => slide(page, 'P', '6'),
    async page => { await slide(page, 'P', '1'); await slide(page, 'Slow for the last', '40') },
    async page => { await pick(page, 'Floor', '1'); await slide(page, 'I', '1') },
  ],
  'drone-hover': [
    page => slide(page, 'Throttle', '36'),
    async page => {
      for (const name of ['Lean right: Front right speeds up', 'Lean right: Back right speeds up', 'Lean forwards: Front left speeds up', 'Lean forwards: Front right speeds up', 'Turn clockwise: Front left speeds up', 'Turn clockwise: Back right speeds up']) await button(page, name).click()
    },
    page => pick(page, 'Trust in the gyro', '0.98'),
    page => slide(page, 'D', '2'),
    async page => { await tick(page, 'Gust at 4 s'); await tick(page, 'Carry the camera'); await slide(page, 'Throttle', '44'); await slide(page, 'P', '8'); await slide(page, 'D', '3') },
  ],
  'solar-station': [
    page => pick(page, 'Computer', '12'),
    page => pick(page, 'Panel tilt', '65'),
    page => pick(page, 'Panel', '30'),
    page => pick(page, 'Battery', 'lead12'),
    async page => { await tick(page, 'Tree shades the panel'); await pick(page, 'Panel', '50') },
  ],
  'quiet-board': [
    page => pick(page, 'Sensor’s ground', 'star'),
    async page => { await tick(page, '100 nF across the motor'); await pick(page, 'Capacitors at the chip', 'both') },
    page => pick(page, 'Sensor’s cable', 'twisted'),
    async page => { await pick(page, 'Shield', 'one'); await tick(page, 'RC filter at the pin') },
    page => pick(page, 'Gate resistor', '220'),
  ],
}
for (const [id, steps] of Object.entries(LABS)) test(`finish the ${id} project`, async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  await page.goto(`/#/projects/${id}`)
  for (const [i, step] of steps.entries()) {
    await check(page)
    await expect(page.locator('.feedback.bad'), `step ${i + 1} should need some work`).toBeVisible()
    await step(page)
    if (i < steps.length - 1) await next(page)
  }
  await finish(page)
  expect(errors).toEqual([])
})
