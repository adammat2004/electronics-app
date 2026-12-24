import { expect, test, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { TASKS } from '../src/content/tasks'

test.describe.configure({ mode: 'parallel' })

async function useInput(page: Page, id: string) {
  const button = page.getByRole('button', { name: 'Hold to press the button' })
  const slider = page.getByRole('slider').first()
  switch (id) {
    case 'button-led':
    case 'pi-blink':
      await button.focus()
      await page.keyboard.down('Space')
      await expect(page.locator('.pin-reading')).toContainText('HIGH')
      // The polling version checks the button once per second.
      if (id === 'pi-blink') await page.waitForTimeout(1200)
      await page.keyboard.up('Space')
      break
    case 'reaction-timer':
      await expect(page.locator('.pin-reading')).toContainText('D13 HIGH')
      await button.press('Space', { delay: 100 })
      break
    case 'servo-dial':
    case 'thermometer':
    case 'dimmer':
    case 'fan':
      await slider.press('End')
      break
    case 'night-light':
      await slider.press('Home')
      break
    case 'weather':
      await page.getByRole('slider', { name: 'Air pressure' }).press('Home')
      break
    case 'buzzer-counter':
      for (let n = 0; n < 2; n++) {
        await button.press('Space', { delay: 120 })
        await page.waitForTimeout(450)
      }
      break
    case 'crossing':
      await button.press('Space', { delay: 200 })
      await page.waitForTimeout(5000)
      break
    case 'pi-reaction':
      for (let n = 0; n < 3; n++) {
        await expect(page.locator('.pin-reading')).toContainText('GPIO17 HIGH', { timeout: 8000 })
        await button.press('Space', { delay: 120 })
        await expect(page.locator('.pin-reading', { hasText: 'GPIO17 HIGH' })).toHaveCount(0)
      }
      break
    case 'pi-alarm':
      await expect(page.locator('.ide-serial')).toContainText('Armed', { timeout: 8000 })
      await button.focus()
      await page.keyboard.down('Space')
      await page.waitForTimeout(800)
      await page.keyboard.up('Space')
      await expect(page.locator('.ide-serial')).toContainText('re-armed', { timeout: 8000 })
      break
    case 'pi-dashboard':
      await page.getByRole('button', { name: 'Refresh' }).click()
      break
    case 'parking-sensor':
      await slider.press('Home')
      break
    case 'security-light': {
      const walk = page.getByLabel('Someone is walking past')
      await slider.press('Home')
      await walk.check()
      await page.waitForTimeout(200)
      await walk.uncheck()
      await expect(page.locator('.ide-serial')).toContainText('lamp off', { timeout: 9000 })
      break
    }
    case 'turntable':
      await expect(page.locator('.ide-serial')).toContainText('Photo 3', { timeout: 20_000 })
      break
    case 'rover':
      await expect(page.getByRole('button', { name: /Next step|Finish project/ })).toBeVisible({ timeout: 40_000 })
      break
    case 'oled-gauge':
      await slider.press('End')
      break
    case 'wifi-lamp': {
      const output = page.frameLocator('.browser-frame').locator('body')
      await expect(output).toContainText('The lamp is OFF', { timeout: 15_000 })
      await output.getByRole('link', { name: 'Turn on' }).click()
      await expect(output).toContainText('The lamp is ON')
      await output.getByRole('link', { name: 'Turn off' }).click()
      break
    }
  }
}

for (const [id, tasks] of Object.entries(TASKS)) {
  if (id === 'blink-led') continue // covered from the fresh dashboard
  test(`complete every step of ${id} in the simulator`, async ({ page }) => {
    test.setTimeout(90_000)
    const errors: string[] = []
    page.on('pageerror', e => errors.push(e.message))
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    await page.goto('/#/projects/' + id)
    for (const [i, { task }] of tasks.entries()) {
      await test.step(`Step ${i+1} · ${task.kind}`, async () => {
        await expect(page.getByText(`Step ${i+1} of ${tasks.length}`)).toBeVisible()
        switch (task.kind) {
          case 'quiz':
            await page.locator('.quiz button').nth(task.answer).click()
            await button('Check answer').click()
            break
          case 'build': {
            await page.getByLabel('Placement guide').check()
            const guide = page.locator('.wire-guide button')
            for (let clicks = 0; clicks < 80 && await guide.count(); clicks++) await guide.click()
            await expect(page.getByText('That’s the right circuit.')).toBeVisible()
            await button('Check my circuit').click()
            break
          }
          case 'code':
            await button('Show solution').click()
            await button('Replace my code').click()
            await expect(page.locator('.code-error')).toHaveCount(0)
            await button('Run & check').click()
            await expect(page.locator('.verdict-note.good')).toBeVisible()
            break
          case 'run':
            await button('Run').click()
            if (task.press || ['dimmer','thermometer','night-light','fan','servo-dial','weather','pi-dashboard','parking-sensor','security-light','oled-gauge','wifi-lamp'].includes(id)) {
              await expect(button('Next step')).toHaveCount(0)
            }
            await useInput(page, id)
            break
        }
        const advance = button(i === tasks.length - 1 ? 'Finish project' : 'Next step')
        await expect(advance).toBeVisible()
        await advance.click()
      })
    }
    await expect(page.getByText('Project complete.')).toBeVisible()
    expect(errors).toEqual([])
  })
}

test('a project finished before it had challenges stays finished, and its challenges are open', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => localStorage.setItem('spark-lab-progress-v1', JSON.stringify({ done: { 'blink-led': true }, projectStep: { 'blink-led': 5 } })))
  await page.reload()
  await page.goto('/#/projects/blink-led')
  await expect(page.getByText('Step 6 of 9')).toBeVisible()
  await expect(page.locator('.step-bars .complete')).toHaveCount(6)
  await page.getByRole('button', { name: 'Next step', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Challenge: heartbeat' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Run & check' })).toBeVisible()
})

for (const width of [320, 1024, 1366]) {
  test(`challenge results fit the page and can be read by everyone at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 820 })
    await page.goto('/')
    await page.evaluate(() => localStorage.setItem('spark-lab-progress-v1', JSON.stringify({ done: { 'button-led': true }, projectStep: { 'button-led': 8 } })))
    await page.reload()
    await page.goto('/#/projects/button-led')
    // The last challenge stays locked until the earlier ones pass, but a saved place still opens.
    await page.getByRole('button', { name: 'Get a hint' }).click()
    await page.getByRole('button', { name: 'Show solution' }).click()
    await page.getByRole('button', { name: 'Run & check' }).click()
    await expect(page.locator('.verdict-note.bad .fail')).toBeVisible()
    expect(await page.evaluate(() => document.body.scrollWidth - innerWidth)).toBeLessThanOrEqual(1)
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
    expect(violations.map(v => [v.id, v.nodes.map(n => n.target)])).toEqual([])
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/challenge-${width}.png`, fullPage: width === 320 })
  })
}
