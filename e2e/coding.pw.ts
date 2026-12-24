import { expect, test, type Locator, type Page } from '@playwright/test'
import { CODE_LESSONS, CODE_PROJECTS } from '../src/content/coding'
import { answerQuiz, nextTask, openLesson } from './helpers'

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
    await openLesson(page, `/theory/${lesson.id}`)
    const card = page.locator('.code-exercise')
    for (const _ of lesson.parts.filter(p => p.exercise)) {
      await expect(button(page, 'Skip for now')).toBeVisible()
      await button(card, 'Show solution').click()
      await button(card, 'Replace my code').click()
      await runUntilRight(page, card, button(card, 'Run'))
      await nextTask(page)
    }
    await answerQuiz(page)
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
  await openLesson(page, '/theory/python-basics')
  const card = page.locator('.code-exercise')
  const editor = card.getByRole('textbox')
  await editor.fill('print("oops"')
  await button(card, 'Run').click()
  await expect(card.locator('.verdict-note.bad')).toBeVisible()
  await expect(button(page, 'Continue')).toHaveCount(0)
  const solution = CODE_LESSONS.find(l => l.id === 'python-basics')!.parts.find(p => p.exercise)!.exercise!.solution
  await editor.fill(solution)
  await runUntilRight(page, card, button(card, 'Run'))
  await page.reload()
  await expect(editor).toHaveValue(solution)
  await expect(card.getByText('Done', { exact: true })).toBeVisible()
})
