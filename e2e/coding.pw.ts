import { expect, test, type Locator, type Page } from '@playwright/test'
import { CODE_LESSONS, CODE_PROJECTS } from '../src/content/coding'

test.describe.configure({ mode: 'parallel' })
const button = (page: Page | Locator, name: string) => page.getByRole('button', { name, exact: true })

/** Runs the code and answers anything it asks for until it has been marked as right. */
async function runUntilRight(page: Page, area: Locator, run: Locator) {
  await run.click()
  const good = area.locator('.verdict-note.good')
  const box = page.getByLabel('Type your answer')
  await expect(async () => {
    if (await box.isVisible()) {
      // One program keeps asking until it is told "done".
      const asked = (await page.locator('.code-output').allInnerTexts()).some(t => t.includes('or done:'))
      await box.fill(asked ? 'done' : '7')
      await box.press('Enter')
    }
    await expect(good).toBeVisible({ timeout: 250 })
  }).toPass({ timeout: 25_000 })
}

for (const lesson of CODE_LESSONS) {
  test(`finish the coding lesson ${lesson.id}`, async ({ page }) => {
    test.setTimeout(120_000)
    await page.goto(`/#/theory/${lesson.id}`)
    const cards = page.locator('.code-exercise')
    await expect(cards).toHaveCount(lesson.parts.filter(p => p.exercise).length)
    for (const card of await cards.all()) {
      await button(card, 'Show solution').click()
      await button(card, 'Replace my code').click()
      await runUntilRight(page, card, button(card, 'Run'))
      const stop = button(card, 'Stop')
      if (await stop.isVisible()) await stop.click()
    }
    const groups = page.locator('fieldset')
    for (const [i, q] of lesson.quiz.entries()) await button(groups.nth(i), q.opts[q.right]).click()
    await button(page, 'Mark lesson complete').click()
    await expect(page.locator('.next-up')).toBeVisible()
  })
}

for (const project of CODE_PROJECTS) {
  test(`complete the coding project ${project.id}`, async ({ page }) => {
    test.setTimeout(120_000)
    await page.goto(`/#/projects/${project.id}`)
    for (let i = 0; i < project.steps.length; i++) {
      await expect(page.getByText(`Step ${i + 1} of ${project.steps.length}`)).toBeVisible()
      await button(page, 'Show solution').click()
      await button(page, 'Replace my code').click()
      await runUntilRight(page, page.locator('.step-card'), button(page, 'Run & check'))
      await button(page, i === project.steps.length - 1 ? 'Finish project' : 'Next step').click()
    }
    await expect(page.getByText('Project complete.')).toBeVisible()
    await page.reload()
    await expect(page.getByText('Project complete.')).toBeVisible()
  })
}

test('write code by hand, get it wrong, fix it and keep it after a reload', async ({ page }) => {
  await page.goto('/#/theory/python-basics')
  const card = page.locator('.code-exercise').first()
  const editor = card.getByRole('textbox')
  await editor.fill('print("oops"')
  await button(card, 'Run').click()
  await expect(card.locator('.verdict-note.bad')).toBeVisible()
  await expect(button(page, 'Finish the exercises first')).toBeDisabled()
  const solution = CODE_LESSONS.find(l => l.id === 'python-basics')!.parts.find(p => p.exercise)!.exercise!.solution
  await editor.fill(solution)
  await runUntilRight(page, card, button(card, 'Run'))
  await page.reload()
  await expect(editor).toHaveValue(solution)
  await expect(card.getByText('Done', { exact: true })).toBeVisible()
})
