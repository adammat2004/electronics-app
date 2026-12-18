import { expect, test, type Page } from '@playwright/test'
import { TASKS } from '../src/content/tasks'

test.describe.configure({ mode: 'parallel' })

async function useInput(page: Page, id: string, coding: boolean) {
  const button = page.getByRole('button', { name: 'Hold to press the button' })
  const slider = page.getByRole('slider').first()
  switch (id) {
    case 'button-led':
    case 'pi-blink':
      await button.focus()
      await page.keyboard.down('Space')
      await expect(page.locator('.pin-reading')).toContainText(id === 'button-led' && coding ? 'LOW' : 'HIGH')
      // The polling version checks the button once per second.
      if (id === 'pi-blink' && !coding) await page.waitForTimeout(1200)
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
      await slider.press(coding ? 'Home' : 'End')
      break
    case 'night-light':
      await slider.press(coding ? 'End' : 'Home')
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
      await page.waitForTimeout(coding ? 10500 : 5000)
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
      await page.waitForTimeout(coding ? 4500 : 800)
      await page.keyboard.up('Space')
      if (!coding) await expect(page.locator('.ide-serial')).toContainText('re-armed', { timeout: 8000 })
      break
    case 'pi-dashboard': {
      const refresh = page.getByRole('button', { name: 'Refresh' })
      if (coding) await page.getByLabel('Page path').fill('/hot')
      await refresh.click()
      if (coding) {
        const output = page.frameLocator('.browser-frame').locator('body')
        await expect(output).toHaveText('No')
        await slider.press('End')
        await refresh.click()
        await expect(output).toHaveText('Yes')
      }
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
            await button('Run').click()
            await useInput(page, id, true)
            break
          case 'run':
            await button('Run').click()
            if (task.press || ['dimmer','thermometer','night-light','fan','servo-dial','weather','pi-dashboard'].includes(id)) {
              await expect(button('Next step')).toHaveCount(0)
            }
            await useInput(page, id, false)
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
