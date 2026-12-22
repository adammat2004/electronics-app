import { expect, test, type Page } from '@playwright/test'

test.describe.configure({ mode: 'parallel' })
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const pick = (page: Page, name: string, value: string) => page.getByRole('combobox', { name, exact: true }).selectOption(value)
const slide = (page: Page, name: string, value: string) => page.getByRole('slider', { name, exact: true }).fill(value)

test('choose a career path, finish its first lesson and carry on', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: /Electrical engineer/ }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Electrical engineer' })).toBeVisible()
  await button(page, 'Start path').click()
  await expect(page.getByRole('heading', { level: 1, name: /Ohm.s law/ })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Unit 1 · Foundations' })).toBeVisible()
  await expect(page.locator('.lesson-unit a[aria-current=page]')).toHaveText('Ohm’s law')
  await page.evaluate(() => {
    const key = 'spark-lab-progress-v1'
    const p = JSON.parse(localStorage.getItem(key)!)
    localStorage.setItem(key, JSON.stringify({ ...p, done: { 'ohms-law': true } }))
  })
  await page.goto('/#/')
  await page.reload()
  await expect(page.locator('.spotlight h2')).toHaveText('Series and parallel circuits')
  await expect(page.getByRole('heading', { name: 'Coming up in Electrical engineer' })).toBeVisible()
  await page.locator('.progress-panel').getByRole('link', { name: 'View your path' }).click()
  await expect(page.getByText('1 of 29 finished')).toBeVisible()
  await expect(page.getByText('This is your current path')).toBeVisible()
  // The old address still works.
  await page.goto('/#/path')
  await expect(page).toHaveURL(/#\/paths\/electrical-engineer$/)
  await page.goto('/#/paths/robotics-engineer')
  await expect(page.getByText(/^1 of \d+ finished$/)).toBeVisible()
})

/** Do every experiment in a lesson, answer its quiz and mark it complete. */
const LESSONS: Record<string, (page: Page) => Promise<void>> = {
  schematics: async page => {
    for (const name of ['Resistor', 'Battery', 'LED', 'Switch', 'Capacitor', 'Diode', 'Ground', 'NPN transistor']) {
      await button(page, name).click()
      if (name !== 'NPN transistor') await button(page, 'Next symbol').click()
    }
    await button(page, 'Point R').click()
    await button(page, 'Point P').click()
    await button(page, 'Check net').click()
    await expect(page.getByText('far side of a part', { exact: false })).toBeVisible()
    await button(page, 'Point P').click()
    await button(page, 'Point S').click()
    await button(page, 'Check net').click()
  },
  kirchhoff: async page => {
    await pick(page, 'R₃', '2200')
    await pick(page, 'R₁', '4700')
    await pick(page, 'R₁', '220')
    await pick(page, 'R₂', '220')
  },
  thevenin: async page => {
    await pick(page, 'Load', '5000')
    await pick(page, 'Load', '10000')
    await pick(page, 'R₁', '1000')
  },
  diodes: async page => {
    await slide(page, 'Supply', '5')
    await button(page, 'Reverse it').click()
    await button(page, 'Turn forward').click()
    await pick(page, 'Diode', 'blue')
    await page.getByRole('checkbox', { name: 'Protection diode' }).check()
    await button(page, 'Turn battery around').click()
  },
  zener: async page => {
    await slide(page, 'Input', '12')
    await pick(page, 'Load', '100')
    await pick(page, 'Load', '470')
    await pick(page, 'Series resistor', '470')
    await pick(page, 'Load', '1000')
  },
  rectifiers: async page => {
    await pick(page, 'Rectifier', 'half')
    await pick(page, 'Rectifier', 'bridge')
    await pick(page, 'Smoothing capacitor', '1000')
  },
  batteries: async page => {
    await pick(page, 'Battery', 'coin')
    await slide(page, 'Load', '500')
    await pick(page, 'Battery', 'li')
  },
  regulators: async page => {
    await slide(page, 'Input', '6')
    await slide(page, 'Input', '12')
    await slide(page, 'Load', '500')
    await pick(page, 'Regulator', 'buck')
  },
  multimeter: async page => {
    await pick(page, 'Red probe', 'A')
    await expect(page.locator('.meter-value')).toHaveText('8.98 V')
    await pick(page, 'Red probe', 'D')
    await button(page, 'Resistance and continuity').click()
    await expect(page.locator('.meter-value')).toHaveText('Err')
    await button(page, 'Disconnect battery').click()
    await button(page, 'Put the red probe on point C').click()
    await button(page, 'Put the black probe on point D').click()
    await expect(page.locator('.meter-value')).toHaveText('470.0 Ω')
    await pick(page, 'Black probe', 'B')
    await button(page, 'Connect battery').click()
    await button(page, 'Milliamps').click()
    await button(page, 'Open switch').click()
    await pick(page, 'Red probe', 'A')
  },
  soldering: async page => {
    await button(page, 'Solder it').click()
    await slide(page, 'Iron', '450')
    await slide(page, 'Contact time', '8')
    await button(page, 'Solder it').click()
    await slide(page, 'Iron', '340')
    await slide(page, 'Contact time', '3')
    await button(page, 'Solder it').click()
  },
  'fault-finding': async page => {
    let low = 1, high = 8
    while (low < high) {
      const n = Math.floor((low + high) / 2)
      const probe = button(page, `Test after stage ${n}`)
      await probe.click()
      if ((await probe.textContent())!.includes('5 V')) low = n + 1
      else high = n
    }
    await button(page, `Stage ${low} is broken`).click()
  },
  'bench-safety': async page => {
    for (const [i, answer] of ['Safe', 'Stop', 'Stop', 'Safe', 'Stop', 'Stop', 'Safe'].entries()) {
      await page.locator('.triage > li').nth(i).getByRole('button', { name: answer }).click()
    }
  },
}

for (const [id, run] of Object.entries(LESSONS)) {
  test(`complete the ${id} lesson`, async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', e => errors.push(e.message))
    await page.goto('/#/theory/' + id)
    await expect(button(page, 'Finish the experiments first')).toBeDisabled()
    await run(page)
    await expect(page.locator('.try-goals li:not(.met)')).toHaveCount(0)
    const questions = page.locator('fieldset')
    for (let i = 0; i < await questions.count(); i++) {
      const options = questions.nth(i).getByRole('button')
      for (let k = 0; k < await options.count(); k++) {
        await options.nth(k).click()
        if ((await questions.nth(i).getByRole('status').textContent())!.startsWith('Correct')) break
      }
    }
    await button(page, 'Mark lesson complete').click()
    await expect(page.locator('.next-up')).toBeVisible()
    expect(errors).toEqual([])
  })
}

async function check(page: Page) { await page.locator('.step-actions').getByText('Check result').click() }
async function next(page: Page) {
  await check(page)
  await page.locator('.step-actions').getByText('Next step').click()
}
async function finish(page: Page) {
  await check(page)
  await button(page, 'Finish project').click()
  await page.reload()
  await expect(page.getByText('Project complete.')).toBeVisible()
}

test('predict every value in the loaded divider', async ({ page }) => {
  await page.goto('/#/projects/circuit-analysis')
  await page.getByLabel('Output voltage (V)').fill('3')
  await check(page)
  await expect(page.locator('.feedback.bad')).toBeVisible()
  await expect(page.locator('.lab-metrics')).not.toContainText('6.00 V')
  await page.getByLabel('Output voltage (V)').fill('6')
  await check(page)
  await expect(page.locator('.lab-metrics')).toContainText('6.00 V')
  await button(page, 'Next step').click()
  await page.getByLabel('Output voltage with load (V)').fill('4.5')
  await next(page)
  await page.getByLabel('Current through R₁ (mA)').fill('2.25')
  await check(page)
  await expect(page.locator('.feedback.bad')).toContainText('one branch')
  await page.getByLabel('Current through R₁ (mA)').fill('4,5')
  await next(page)
  await page.getByLabel('Vth (V)').fill('6')
  await page.getByLabel('Rth (Ω)').fill('667')
  await next(page)
  await page.getByLabel('Connect 2 kΩ load').check()
  await check(page)
  await expect(page.locator('.feedback.bad')).toContainText('sags')
  await pick(page, 'R₁ and R₂', 'c')
  await finish(page)
})

test('design a supply that stays cool at 500 mA', async ({ page }) => {
  await page.goto('/#/projects/power-supply')
  await pick(page, 'Rectifier', 'half')
  await next(page)
  await pick(page, 'Rectifier', 'bridge')
  await next(page)
  await pick(page, 'Capacitor', '470')
  await check(page)
  await expect(page.locator('.feedback.bad')).toContainText('1.7 V')
  await pick(page, 'Capacitor', '1000')
  await next(page)
  await pick(page, 'Regulator', 'linear')
  await next(page)
  await pick(page, 'Load', '500')
  await check(page)
  await expect(page.locator('.feedback.bad')).toContainText('°C')
  await pick(page, 'Regulator', 'buck')
  await finish(page)
})

test('keep a sensor running for most of a year', async ({ page }) => {
  await page.goto('/#/projects/portable-power')
  await check(page)
  await expect(page.locator('.feedback.bad')).toContainText('can’t hold 3.3 V')
  await pick(page, 'Battery', 'aa3')
  await next(page)
  await pick(page, 'Battery', 'pp3')
  await pick(page, 'Regulator', 'buck')
  await next(page)
  await pick(page, 'Battery', 'aa3')
  await pick(page, 'Regulator', 'mcp1700')
  await pick(page, 'Take a reading', 'ten')
  await next(page)
  await pick(page, 'Battery', 'li')
  await pick(page, 'Charger', 'usb')
  await page.getByLabel('Protected cell').check()
  await check(page)
  await expect(page.locator('.feedback.bad')).toContainText('Never connect')
  await pick(page, 'Charger', 'cccv')
  await next(page)
  await pick(page, 'Take a reading', 'hour')
  await finish(page)
})

test('diagnose four broken lamps', async ({ page }) => {
  await page.goto('/#/projects/fault-finder')
  await pick(page, 'Red probe', 'D')
  await pick(page, 'Black probe', 'E')
  await next(page)
  for (const fault of ['joint', 'reversed', 'battery']) {
    await pick(page, 'Red probe', 'B')
    await pick(page, 'Red probe', 'C')
    await pick(page, 'Your diagnosis', 'switch')
    await check(page)
    await expect(page.locator('.feedback.bad')).toBeVisible()
    await pick(page, 'Your diagnosis', fault)
    await next(page)
  }
  await pick(page, 'Your diagnosis', 'resistor')
  await pick(page, 'Red probe', 'A')
  await pick(page, 'Red probe', 'C')
  await check(page)
  await expect(page.locator('.feedback.bad')).toContainText('prove it')
  await button(page, 'Resistance and continuity').click()
  await button(page, 'Disconnect battery').click()
  await pick(page, 'Black probe', 'D')
  await expect(page.locator('.meter-value')).toHaveText('47.0 kΩ')
  await finish(page)
})
