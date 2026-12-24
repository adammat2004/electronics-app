import { expect, test, type Page } from '@playwright/test'
import { CONCEPTS } from '../src/content/path'
import { button, completeLesson, nextTask, onward, openLesson, pick, slide, solve } from './helpers'

test.describe.configure({ mode: 'parallel' })
const choose = (page: Page, group: string, name: string) => page.getByRole('group', { name: group, exact: true }).getByRole('button', { name, exact: true }).click()
const met = (page: Page, n: number) => expect(page.locator('.try-goals li.met')).toHaveCount(n)

const LESSONS: Record<string, (page: Page) => Promise<void>> = {
  'ohms-law': async page => {
    await slide(page, 'Resistance', '500')
    await slide(page, 'Voltage', '12')
    await met(page, 1)
    await slide(page, 'Resistance', '600')
    await nextTask(page)
    await choose(page, 'Red LED on a 5 V pin (2 V drop)', '100 Ω')
    await expect(page.getByText('30.0 mA', { exact: false })).toContainText('too much')
    await choose(page, 'Red LED on a 5 V pin (2 V drop)', '220 Ω')
    await choose(page, 'Blue LED on a 5 V pin (3 V drop)', '100 Ω')
    await choose(page, 'Red LED on a 9 V battery (2 V drop)', '470 Ω')
  },
  breadboard: async page => {
    const trace = page.getByRole('group', { name: 'Breadboard: choose a hole' })
    await trace.getByRole('button', { name: 'Hole c12', exact: true }).click()
    await met(page, 0)
    await trace.getByRole('button', { name: 'Hole a12', exact: true }).click()
    await trace.getByRole('button', { name: 'Hole f20', exact: true }).click()
    await trace.getByRole('button', { name: 'Top minus rail, hole 4', exact: true }).click()
    await nextTask(page)
    const leg = (hole: string) => button(page, `Leg in hole ${hole}`).click()
    await leg('b5'); await leg('d5')
    await expect(page.getByText('Shorted out.', { exact: false })).toBeVisible()
    await leg('b5'); await leg('b9')
    await leg('e20'); await leg('f20')
  },
  'series-parallel': async page => {
    await slide(page, 'R2', '440')
    await slide(page, 'R1', '1000')
    await slide(page, 'R2', '1000')
    await page.getByRole('checkbox', { name: 'Remove R2' }).check()
    await expect(page.locator('.lab-metrics')).toContainText('No path')
    await choose(page, 'Circuit type', 'Parallel')
    await expect(page.locator('.lab-metrics')).toContainText('9.0 mA, 9.00 V')
    await page.getByRole('checkbox', { name: 'Remove R2' }).uncheck()
    await slide(page, 'R1', '200')
    await slide(page, 'R2', '200')
  },
  'digital-pins': async page => {
    await choose(page, 'Pin 13', 'HIGH')
    await choose(page, 'Pin 13', 'LOW')
    await nextTask(page)
    await solve(page)
    await nextTask(page)
    await pick(page, 'Wire from pin 7 to', '3V')
    await pick(page, 'Wire from pin 7 to', 'GND')
  },
  pullups: async page => {
    await choose(page, 'Pin 2 setup', 'No resistor')
    await met(page, 1)
    await choose(page, 'Pin 2 setup', 'Pull-up resistor')
    await met(page, 2)
    await page.locator('.try-it .hold-button').focus()
    await page.keyboard.down('Space')
    await met(page, 3)
    await page.keyboard.up('Space')
    await choose(page, 'Pin 2 setup', 'INPUT_PULLUP')
    await met(page, 4)
    await nextTask(page)
    await solve(page)
    // The circuit under the code answers the button too.
    const card = page.locator('.code-exercise')
    await card.locator('.hold-button').focus()
    await page.keyboard.down('Space')
    await expect(card.getByRole('img', { name: /button is pressed and the LED is lit/ })).toBeVisible()
    await page.keyboard.up('Space')
    await expect(card.getByRole('img', { name: /not pressed and the LED is off/ })).toBeVisible()
  },
  pwm: async page => {
    await slide(page, 'analogWrite value', '128')
    await slide(page, 'analogWrite value', '64')
    await slide(page, 'analogWrite value', '26')
    await met(page, 2)
    await page.getByRole('checkbox', { name: 'Slow motion' }).check()
    await nextTask(page)
    await solve(page)
  },
  dividers: async page => {
    await slide(page, 'R2 (bottom)', '50')
    await slide(page, 'R1 (top)', '90')
    await slide(page, 'R2 (bottom)', '90')
    await slide(page, 'R1 (top)', '83')
    await met(page, 3)
    await choose(page, 'Top part', 'Light sensor')
    await slide(page, 'R2 (bottom)', '50')
    await slide(page, 'Light level', '100')
    await slide(page, 'Light level', '0')
  },
  power: async page => {
    await pick(page, 'Resistor', '10')
    await pick(page, 'Resistor', '220')
    await nextTask(page)
    await pick(page, 'Battery', '2')
    await pick(page, 'It powers', '45')
    await met(page, 1)
    await pick(page, 'Battery', '1')
    await pick(page, 'It powers', '600')
  },
  capacitors: async page => {
    await button(page, 'Charge').click()
    await met(page, 1)
    await button(page, 'Discharge').click()
    await met(page, 2)
    await pick(page, 'Resistor', '100000')
    await met(page, 3)
    await pick(page, 'Resistor', '1000')
    await pick(page, 'Capacitor', '0.00001')
  },
  'analog-read': async page => {
    await slide(page, 'Voltage on A0', '1')
    await slide(page, 'Voltage on A0', '2.5')
    await slide(page, 'Voltage on A0', '5')
    await nextTask(page)
    await solve(page)
    const card = page.locator('.code-exercise')
    await expect(card.getByRole('img', { name: /knob is at 50% and the LED is off/ })).toBeVisible()
    await slide(page, 'Knob on A0', '80')
    await expect(card.getByRole('img', { name: /knob is at 80% and the LED is lit/ })).toBeVisible()
  },
  millis: async page => {
    await slide(page, 'LED B interval', '2000')
    await nextTask(page)
    await solve(page)
    await nextTask(page)
    await met(page, 0)
    await button(page, 'Press WAIT').click()
    await met(page, 1)
    await expect(page.locator('.try-goals li.met')).toHaveCount(2, { timeout: 15_000 })
  },
  interrupts: async page => {
    const tap = async (n: number) => {
      for (let i = 0; i < n; i++) { await button(page, 'Tap the button').click(); await page.waitForTimeout(260) }
    }
    await button(page, 'Start the clock').click()
    await tap(6)
    await met(page, 1)
    await page.getByRole('checkbox', { name: 'Real, bouncy button' }).check()
    await tap(1)
    await met(page, 2)
    await page.getByRole('checkbox', { name: 'Debounce in code' }).check()
    await tap(3)
    await expect(page.locator('.lab-metrics')).toContainText('Interrupt ran3 times')
    await nextTask(page)
    await solve(page)
  },
  binary: async page => {
    for (const bit of ['Bit 2, worth 4: 1', 'Bit 1, worth 2: 0', 'Bit 0, worth 1: 1']) await button(page, bit).click()
    await expect(page.locator('.lab-metrics')).toContainText('0x2A')
    for (const bit of ['Bit 3, worth 8: 1', 'Bit 2, worth 4: 0', 'Bit 0, worth 1: 0']) await button(page, bit).click()
    await met(page, 2)
    await page.locator('.try-it').getByRole('button', { name: 'Clear', exact: true }).click()
    await button(page, 'Flip all (~)').click()
    await button(page, '+1').click()
    await nextTask(page)
    await solve(page)
  },
  'logic-gates': async page => {
    const table = page.locator('.try-it')
    await table.getByRole('button', { name: 'Input B: 0' }).click()
    await table.getByRole('button', { name: 'Input A: 1' }).click()
    await table.getByRole('button', { name: 'Input B: 1' }).click()
    await met(page, 3)
    await nextTask(page)
    const box = page.locator('.try-it')
    for (const [i, gate] of ['XOR', 'NAND', 'OR', 'AND'].entries()) {
      await expect(box.getByRole('group', { name: 'Which gate is it?' })).toHaveCount(0)
      for (const name of [/Input A/, /Input B/, /Input A/, /Input B/]) await box.getByRole('button', { name }).click()
      if (i === 0) {
        await box.getByRole('button', { name: 'OR', exact: true }).click()
        await expect(box.locator('.verdict.bad')).toContainText('Not OR')
      }
      await box.getByRole('button', { name: gate, exact: true }).click()
      await box.getByRole('button', { name: i === 3 ? 'Finish' : 'Next box' }).click()
    }
    await nextTask(page)
    await solve(page)
  },
  transistors: async page => {
    await choose(page, 'Pin 9', 'HIGH')
    await choose(page, 'Base resistor', '10 kΩ')
    await choose(page, 'Load', 'LED + 220 Ω')
    await nextTask(page)
    await pick(page, 'Base', 'pin')
    await pick(page, 'Collector', 'gnd')
    await pick(page, 'Emitter', 'load')
    await expect(page.getByText('upside down', { exact: false })).toBeVisible()
    await pick(page, 'Collector', 'load')
    await pick(page, 'Emitter', 'gnd')
  },
  'motor-power': async page => {
    await button(page, 'Switch the motor off').click()
    await expect(page.getByText('about 60 V', { exact: false })).toBeVisible()
    await choose(page, 'Flyback diode', 'With diode')
    await button(page, 'Switch the motor off').click()
    await nextTask(page)
    await button(page, 'Move the servo').click()
    await met(page, 1)
    await pick(page, 'Servo + wire goes to', 'own')
    await button(page, 'Move the servo').click()
    await expect(page.locator('.lab-metrics')).toContainText('Ignores it')
    await page.getByRole('checkbox', { name: /Join the supply/ }).check()
    await button(page, 'Move the servo').click()
  },
  'i2c-spi': async page => {
    await page.getByRole('checkbox', { name: 'OLED display plugged in' }).check()
    await button(page, 'Run I2C scanner').click()
    await met(page, 1)
    for (const d of ['LCD screen', 'OLED display', 'BME280 sensor']) await page.getByRole('checkbox', { name: `${d} plugged in` }).uncheck()
    await button(page, 'Run I2C scanner').click()
    await met(page, 2)
    await nextTask(page)
    for (let i = 0; i < 9; i++) await button(page, 'Next bit').click()
    await met(page, 1)
    await button(page, '0x50 (nobody)').click()
    for (let i = 0; i < 9; i++) await button(page, 'Next bit').click()
    await nextTask(page)
    await choose(page, 'CS for the SD card (pin 10)', 'LOW')
    await choose(page, 'CS for the colour screen (pin 9)', 'LOW')
  },
  datasheets: async page => {
    const rows = ['Supply voltage (+Vs)', 'Scale factor', 'Specified temperature range', 'Accuracy', 'Supply current']
    await button(page, 'Supply voltage').click()
    await expect(page.getByText('Not that row.', { exact: false })).toBeVisible()
    for (const [i, row] of rows.entries()) {
      await button(page, row).click()
      await button(page, i === rows.length - 1 ? 'Finish' : 'Next question').click()
    }
    await nextTask(page)
    await button(page, 'Right').click()
    await met(page, 0)
    await button(page, 'Left').click()
    await nextTask(page)
    await slide(page, 'Sensor output', '0.87')
    await slide(page, 'Sensor output', '0.32')
  },
  'arduino-vs-pi': async page => {
    const sort = async (answers: string[]) => {
      for (const [i, a] of answers.entries()) await page.locator('.triage > li').nth(i).getByRole('button', { name: a, exact: true }).click()
    }
    await sort(['Raspberry Pi'])
    await expect(page.locator('.triage li.wrong')).toHaveCount(1)
    await sort(['Arduino', 'Raspberry Pi', 'Arduino', 'Raspberry Pi', 'Both', 'Arduino'])
    await nextTask(page)
    await sort(['Fine', 'Don’t', 'Fine', 'Don’t', 'Don’t'])
  },
  'python-gpio': async page => {
    for (const pin of ['Pin 11: GPIO17', 'Pin 3: GPIO2', 'Pin 6: GND', 'Pin 2: 5V']) await button(page, pin).click()
    await nextTask(page)
    await solve(page)
  },
  'pi-serial': async page => {
    await button(page, 'Run').click()
    await met(page, 1)
    await page.getByLabel('Temperature at the Arduino').fill('28')
    await met(page, 2)
    const editor = page.getByRole('textbox', { name: 'read_temp.py' })
    await editor.fill((await editor.inputValue()).replace('temp > 25', 'temp > 30'))
    await button(page, 'Run').click()
  },
  'wifi-boards': async page => {
    await button(page, 'Show it').click()
    await expect(page.getByText('comes later', { exact: false })).toBeVisible()
    for (const s of ['Join the network', 'Get an address', 'Ask for the page', 'Build the reply', 'Show it']) await button(page, s).click()
    await nextTask(page)
    await pick(page, 'R1, from sensor to pin', '2200')
    await pick(page, 'R2, from pin to GND', '3300')
    await nextTask(page)
    for (const [i, a] of ['ESP32 or Pico W', 'Uno', 'Raspberry Pi 4', 'ESP32 or Pico W'].entries()) await page.locator('.triage > li').nth(i).getByRole('button', { name: a, exact: true }).click()
  },
}

for (const [id, run] of Object.entries(LESSONS)) test(`complete the ${id} lesson`, ({ page }) => completeLesson(page, id, run))

const PARTS = 4
for (let part = 0; part < PARTS; part++) test(`lessons start with work to do and nothing ticked off, part ${part + 1}`, async ({ page }) => {
  test.setTimeout(120_000)
  for (const c of CONCEPTS.filter((_, i) => i % PARTS === part)) {
    await test.step(c.id, async () => {
      await page.goto('/?lesson=' + c.id + '#' + c.href)
      await onward(page, 'Start lesson')
      while (!await page.locator('.lesson-quiz').count()) {
        const step = await page.locator('.lesson-view').getAttribute('aria-label')
        await expect(page.locator('.lesson-view h2').first()).toBeVisible()
        if (await page.locator('.step-do').count()) {
          await page.waitForTimeout(250)
          expect.soft(await page.locator('.try-goals li.met').count(), `${c.id}, ${step}`).toBe(0)
        }
        await page.locator('.lesson-nav .btn').last().click()
        await expect(page.locator('.lesson-view')).not.toHaveAttribute('aria-label', step!)
      }
      await expect(button(page, 'Finish lesson').or(button(page, 'Next question'))).toBeDisabled()
    })
  }
})

test('a lesson finished before it had experiments stays finished', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => localStorage.setItem('spark-lab-progress-v1', JSON.stringify({ done: { 'ohms-law': true }, quiz: {} })))
  await page.goto('/?again#/theory/ohms-law?step=7')
  await expect(page.getByRole('heading', { name: 'Lesson complete' })).toBeVisible()
})

test('skip a step, come back to it and pick up where you left off', async ({ page }) => {
  await openLesson(page, '/theory/ohms-law')
  await expect(page.getByText('Step 3 of 7')).toBeVisible()
  await button(page, 'Skip for now').click()
  await expect(page.getByRole('heading', { name: 'Why your LED needs a resistor' })).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('heading', { name: 'Change the circuit' })).toBeVisible()
  // Opening the lesson afresh lands on the first step still to do.
  await page.goto('/?later#/theory/ohms-law')
  await expect(page.getByText('Step 3 of 7')).toBeVisible()
  await button(page, 'Step 3 of 7').click()
  await page.locator('.step-list').getByRole('button', { name: 'Finish' }).click()
  await expect(page.getByRole('heading', { name: 'Nearly there' })).toBeVisible()
  await page.locator('.lesson-todo').getByRole('button', { name: 'Choose the resistor' }).click()
  await expect(page.getByText('Step 5 of 7')).toBeVisible()
  await expect(page.locator('.step-list')).toHaveCount(0)
})
