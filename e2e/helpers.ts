import { expect, type Page } from '@playwright/test'
import { conceptById } from '../src/content/path'

export const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
export const pick = (page: Page, name: string, value: string) => page.getByRole('combobox', { name, exact: true }).selectOption(value)
export const slide = (page: Page, name: string, value: string) => page.getByRole('slider', { name, exact: true }).fill(value)

/** Do every experiment in a lesson, answer its quiz and mark it complete. */
export async function completeLesson(page: Page, id: string, experiments: (page: Page) => Promise<void>) {
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  await page.goto('/#' + conceptById(id)!.href)
  await expect(page.getByRole('button', { name: /^Finish the .* first$/ })).toBeDisabled()
  await experiments(page)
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
}

/** Run a lesson's coding exercise with its solution, after its starting code has failed. */
export async function solve(page: Page) {
  const card = page.locator('.code-exercise')
  await card.getByRole('button', { name: 'Run', exact: true }).click()
  await expect(card.locator('.verdict-note.bad')).toBeVisible()
  const stop = card.getByRole('button', { name: 'Stop', exact: true })
  if (await stop.isVisible()) await stop.click()
  await card.getByRole('button', { name: 'Show solution' }).click()
  await card.getByRole('button', { name: 'Replace my code' }).click()
  await card.getByRole('button', { name: 'Run', exact: true }).click()
  await expect(card.locator('.verdict-note.good')).toBeVisible()
  await expect(card.getByText('Done', { exact: true })).toBeVisible()
}

export async function check(page: Page) { await page.locator('.step-actions').getByText('Check result').click() }
export async function next(page: Page) {
  await check(page)
  await page.locator('.step-actions').getByText('Next step').click()
}
export async function finish(page: Page) {
  await check(page)
  await button(page, 'Finish project').click()
  await page.reload()
  await expect(page.getByText('Project complete.')).toBeVisible()
}
