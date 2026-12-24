import { expect, type Page } from '@playwright/test'
import { conceptById } from '../src/content/path'

export const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
export const pick = (page: Page, name: string, value: string) => page.getByRole('combobox', { name, exact: true }).selectOption(value)
export const slide = (page: Page, name: string, value: string) => page.getByRole('slider', { name, exact: true }).fill(value)

export const fill = (page: Page, name: string, value: string) => page.getByRole('textbox', { name, exact: true }).fill(value)
export const tick = (page: Page, name: string, on = true) => page.getByRole('checkbox', { name, exact: true }).setChecked(on)
export async function type(page: Page, ...lines: string[]) {
  const box = page.getByRole('textbox', { name: 'Command' })
  for (const line of lines) {
    await box.fill(line)
    await box.press('Enter')
  }
}

/** Sort every case by trying each answer until one is right. */
export async function sortAll(page: Page) {
  for (const row of await page.locator('.triage > li').all()) for (const option of await row.getByRole('button').all()) {
    await option.click()
    if (await row.evaluate(li => li.classList.contains('right'))) break
  }
}

/** Start a lesson and read on to its first experiment or exercise. */
export async function openLesson(page: Page, href: string) {
  await page.goto('/#' + href)
  await onward(page, 'Start lesson')
  await toTask(page)
}

/** Read on until there is something to do. */
export async function toTask(page: Page) {
  while (await page.locator('.step-read').count()) await onward(page, 'Continue')
}

/** Press a button and wait for the step to change. */
export async function onward(page: Page, name: string) {
  const view = page.locator('.lesson-view')
  const step = await view.getAttribute('aria-label')
  await button(page, name).click()
  await expect(view).not.toHaveAttribute('aria-label', step!)
}

/** Finish the current experiment and carry on to the next. */
export async function nextTask(page: Page) {
  await expect(page.locator('.try-goals > li:not(.met)')).toHaveCount(0)
  await onward(page, 'Continue')
  await toTask(page)
}

/** Answer the quiz by trying each option, then check that the lesson is complete. */
export async function answerQuiz(page: Page) {
  await expect(page.locator('.lesson-quiz')).toBeVisible()
  const last = button(page, 'Finish lesson')
  for (;;) {
    const options = page.locator('.lesson-quiz fieldset button')
    for (let k = 0; k < await options.count(); k++) {
      await options.nth(k).click()
      if ((await page.locator('.lesson-quiz [role=status]').textContent())!.startsWith('Correct')) break
    }
    if (await last.count()) break
    await button(page, 'Next question').click()
  }
  await last.click()
  await expect(page.getByRole('heading', { name: 'Lesson complete' })).toBeVisible()
  await expect(page.locator('.next-up')).toBeVisible()
}

/** Work through a lesson from start to finish. `experiments` calls nextTask between steps. */
export async function completeLesson(page: Page, id: string, experiments: (page: Page) => Promise<void>) {
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  await openLesson(page, conceptById(id)!.href)
  await expect(button(page, 'Skip for now')).toBeVisible()
  await experiments(page)
  await nextTask(page)
  await answerQuiz(page)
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
