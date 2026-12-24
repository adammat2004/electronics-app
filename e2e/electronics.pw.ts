import { expect, test, type Page } from '@playwright/test'
import { button, check, completeLesson, finish, next, nextTask, pick, slide } from './helpers'

test.describe.configure({ mode: 'parallel' })
const bad = (page: Page) => page.locator('.feedback.bad')
const times = async (n: number, fn: () => Promise<void>) => { for (let i = 0; i < n; i++) await fn() }

const LESSONS: Record<string, (page: Page) => Promise<void>> = {
  'ac-signals': async page => {
    await slide(page, 'Frequency', '50')
    await slide(page, 'Peak', '17')
    await slide(page, 'Phase of B', '90')
    await slide(page, 'Phase of B', '180')
  },
  inductors: async page => {
    await pick(page, 'Coil', '500')
    await button(page, 'Switch on').click()
    await button(page, 'Switch off').click()
    await expect(page.locator('.lab-metrics')).toContainText('Over 100 V')
    await page.getByLabel('Flyback diode').check()
    await button(page, 'Switch on').click()
    await button(page, 'Switch off').click()
  },
  impedance: async page => {
    await slide(page, 'Frequency', '200')
    await pick(page, 'Part', 'c')
    await pick(page, 'Part', 'l')
    await pick(page, 'Part', 'lc')
    await slide(page, 'Frequency', '133')
  },
  transformers: async page => {
    await slide(page, 'Secondary turns', '52')
    await slide(page, 'Load current', '2')
    await slide(page, 'Secondary turns', '1200')
    await pick(page, 'Input', 'dc')
  },
  'distance-sensors': async page => {
    await slide(page, 'Distance', '100')
    await expect(page.locator('.lab-metrics').first()).toContainText('5800 µs')
    await slide(page, 'Tilt', '45')
    await slide(page, 'Tilt', '0')
    await slide(page, 'Distance', '450')
    await nextTask(page)
    await pick(page, 'In the room', 'across')
    await pick(page, 'In the room', 'still')
  },
  relays: async page => {
    await page.getByRole('checkbox', { name: 'Coil on' }).check()
    await pick(page, 'Lamp wired to', 'nc')
    await page.getByRole('checkbox', { name: 'Coil on' }).uncheck()
    await nextTask(page)
    await button(page, 'Relay').click()
    for (const job of ['dim', 'motor']) {
      await pick(page, 'Job', job)
      await button(page, 'Relay').click()
      await expect(page.locator('.verdict.bad')).toBeVisible()
      await button(page, 'MOSFET').click()
    }
  },
  'stepper-motors': async page => {
    const coil = (c: string) => button(page, `Coil ${c}`).click()
    await coil('A')
    for (const [on, off] of ['BA', 'CB', 'DC', 'AD']) { await coil(on); await coil(off) }
    await button(page, 'Reset count').click()
    await coil('A')
    for (const [on, off] of ['DA', 'CD']) { await coil(on); await coil(off) }
    await nextTask(page)
    await slide(page, 'motor.step()', '512')
  },
  'h-bridges': async page => {
    const s = (n: string) => page.getByRole('button', { name: n }).click()
    await s('S1,'); await s('S4,')
    await s('S1,'); await s('S4,'); await s('S2,'); await s('S3,')
    await s('S3,'); await s('S1,')
    await s('S2,'); await s('S3,')
    await expect(page.locator('.lab-metrics')).toContainText('Short circuit')
  },
  'pixel-displays': async page => {
    await button(page, 'x 5, y 2').click()
    for (let y = 0; y < 8; y++) await button(page, `x 0, y ${y}`).click()
    for (let y = 0; y < 5; y++) await button(page, `x 7, y ${y}`).click()
    await button(page, 'display.display()').first().click()
    await nextTask(page)
    await pick(page, 'Screen', 'tft')
  },
  'op-amps': async page => {
    await pick(page, 'RF', '100')
    await slide(page, 'Sensor signal', '40')
    await slide(page, 'Sensor signal', '80')
    await pick(page, 'RF', '0')
  },
  comparators: async page => {
    await slide(page, 'Threshold', '2.5')
    await pick(page, 'Hysteresis', '0.5')
  },
  'timer-555': async page => {
    await slide(page, 'RB', '2')
    await pick(page, 'Capacitor', '0.1')
    await slide(page, 'RA', '50')
  },
  'flip-flops': async page => {
    await button(page, 'D is 0').click()
    const clock = page.getByRole('button', { name: 'Pulse the clock' })
    await clock.click()
    await button(page, 'D is 1').click()
    await clock.click()
    await page.getByLabel('Connect D to the opposite of Q').check()
    await times(4, () => clock.click())
  },
  mosfets: async page => {
    await pick(page, 'Gate voltage', '3.3')
    await expect(page.locator('.lab-metrics')).toContainText('Destroyed')
    await pick(page, 'Gate voltage', '5')
    await pick(page, 'MOSFET', 'logic')
    await page.getByLabel('Board is starting up').check()
    await page.getByLabel('Pull-down resistor').check()
  },
  feedback: async page => {
    await pick(page, 'Controller', 'onoff')
    await pick(page, 'Controller', 'p')
    await slide(page, 'P', '20')
    await slide(page, 'P', '3')
    await pick(page, 'Controller', 'pi')
  },
  'pcb-design': async page => {
    await slide(page, 'Current', '2')
    await slide(page, 'Track width', '1')
    await pick(page, 'Layer', 'inner')
    await nextTask(page)
    await slide(page, 'Distance from the chip', '40')
    await slide(page, 'Distance from the chip', '2')
  },
  'web-requests': async page => {
    for (const path of ['/', '/cat', '/lamp?state=on', '/data']) {
      await page.getByLabel('Path').fill(path)
      await button(page, 'Send').click()
    }
    await expect(page.locator('.http').first()).toContainText('"lamp": true')
  },
}
for (const [id, run] of Object.entries(LESSONS)) test(`complete the ${id} lesson`, ({ page }) => completeLesson(page, id, run))

test('power a village over a thin cable', async ({ page }) => {
  await page.goto('/#/projects/power-grid')
  await slide(page, 'Power', '100')
  await next(page)
  await pick(page, 'Step up', '10')
  await next(page)
  await check(page)
  await expect(bad(page)).toContainText('2.5 kV')
  await pick(page, 'Step down', '43')
  await next(page)
  await pick(page, 'Generator', 'dc')
  await next(page)
  await pick(page, 'Generator', 'ac')
  await pick(page, 'Cable', '16')
  await pick(page, 'Step up', '20')
  await pick(page, 'Step down', '87')
  await finish(page)
})

test('tune a radio and recover the sound', async ({ page }) => {
  await page.goto('/#/projects/radio-tuner')
  await slide(page, 'Tuning capacitor', '129')
  await next(page)
  await pick(page, 'Coil', '250')
  await slide(page, 'Tuning capacitor', '281')
  await next(page)
  await slide(page, 'Tuning capacitor', '125')
  await check(page)
  await expect(bad(page)).toContainText('Talk still comes through')
  await pick(page, 'Coil resistance', '15')
  await next(page)
  await page.getByLabel('Detector diode').check()
  await next(page)
  await pick(page, 'Smoothing', '1000')
  await check(page)
  await expect(bad(page)).toContainText('too long')
  await pick(page, 'Smoothing', '10')
  await finish(page)
})

test('turn a 555 into a metronome and a tone', async ({ page }) => {
  await page.goto('/#/projects/metronome')
  await slide(page, 'Knob', '67')
  await next(page)
  await slide(page, 'Knob', '32.5')
  await next(page)
  await page.getByLabel('Diode across RB').check()
  await check(page)
  await expect(bad(page)).toContainText('HIGH for 12%')
  await slide(page, 'Knob', '66.5')
  await next(page)
  await pick(page, 'Fixed resistor', '33')
  await pick(page, 'Knob size', '250')
  await next(page)
  await pick(page, 'Capacitor', '0.022')
  await slide(page, 'Knob', '44.5')
  await finish(page)
})

test('store bits, then count to nine', async ({ page }) => {
  await page.goto('/#/projects/bit-memory')
  const press = (name: string | RegExp) => page.getByRole('button', { name }).click()
  await press(/^S ?Set$/)
  await press(/^R ?Reset$/)
  await next(page)
  await pick(page, 'Circuit', 'flipflop')
  await press('D is 0')
  await press('Pulse the clock')
  await next(page)
  await pick(page, 'Circuit', 'register')
  await press('Input worth 8')
  await press('Input worth 2')
  await press('Pulse the clock')
  await next(page)
  await pick(page, 'Circuit', 'counter')
  await times(5, () => press('Pulse the clock'))
  await next(page)
  await pick(page, 'Reset at', '10')
  await times(10, () => press('Pulse the clock'))
  await finish(page)
})

test('get one pulse from one clap', async ({ page }) => {
  await page.goto('/#/projects/sound-switch')
  await pick(page, 'Bias', '2.5')
  await next(page)
  await pick(page, 'Feedback resistor (RF)', '1000')
  await check(page)
  await expect(bad(page)).toContainText('supply rails')
  await pick(page, 'Feedback resistor (RF)', '100')
  await next(page)
  await slide(page, 'Threshold', '3.5')
  await next(page)
  await page.getByLabel('Envelope detector').check()
  await next(page)
  await check(page)
  await expect(bad(page)).toContainText('pulses')
  await pick(page, 'Hysteresis', '0.3')
  await finish(page)
})

test('tune an arm that holds a weight', async ({ page }) => {
  await page.goto('/#/projects/steady-arm')
  await slide(page, 'P', '20')
  await next(page)
  await slide(page, 'P', '40')
  await next(page)
  await slide(page, 'P', '20')
  await slide(page, 'D', '3')
  await next(page)
  await slide(page, 'I', '40')
  await next(page)
  await page.getByLabel('Add a weight after 3 seconds').check()
  await finish(page)
})

test('route a circuit board that passes its checks', async ({ page }) => {
  await page.goto('/#/projects/circuit-board')
  const route = async (...points: string[]) => { for (const p of points) await page.locator(`[data-at="${p}"]`).click() }
  await route('1,2', '5,1')
  await next(page)
  // Straight through R1's other pad: refused as a short circuit.
  await route('5,1', '9,1')
  await expect(page.locator('.verdict')).toContainText('short circuit')
  await button(page, 'Undo').click()
  await route('9,1', '9,4')
  await route('5,1', '6,0', '9,0', '10,0', '10,2', '15,2')
  await next(page)
  await route('12,0', '12,8')
  await check(page)
  await expect(bad(page)).toContainText('VIN and GATE tracks touch')
  await button(page, 'Undo').click()
  await pick(page, 'Layer', 'bottom')
  await route('12,0', '12,8')
  await next(page)
  await pick(page, 'Layer', 'top')
  await route('13,8', '15,4')
  await check(page)
  await expect(bad(page)).toContainText('Go wider')
  await pick(page, 'Track width', '2')
  await next(page)
  await page.getByLabel('Ground fill').check()
  await finish(page)
})
