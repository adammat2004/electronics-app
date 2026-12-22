import { expect, type Page } from '@playwright/test'

export const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
export const pick = (page: Page, name: string, value: string) => page.getByRole('combobox', { name, exact: true }).selectOption(value)
export const slide = (page: Page, name: string, value: string) => page.getByRole('slider', { name, exact: true }).fill(value)

/** Do every experiment in a lesson, answer its quiz and mark it complete. */
export async function completeLesson(page: Page, id: string, experiments: (page: Page) => Promise<void>) {
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  await page.goto('/#/theory/' + id)
  await expect(button(page, 'Finish the experiments first')).toBeDisabled()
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
