import { expect, test } from '@playwright/test'

for (const [width, height] of [[1280, 720], [1440, 900], [1920, 1080]]) {
  test(`wheel over the circuit scrolls the page only at ${width} × ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.goto('/#/workbench')
    const board = page.locator('.board-viewport')
    await expect(board).toBeVisible()
    await page.evaluate(() => document.fonts.ready)
    for (const id of ['free', 'divider', 'led-test', 'build-blink-led']) {
      await page.getByRole('combobox', { name: 'Circuit', exact: true }).selectOption(id)
      await expect(board).toBeVisible()
      await page.evaluate(() => window.scrollTo(0, 0))
      // The board remounts when the circuit changes, so wait until the new one has a size.
      await expect.poll(() => board.boundingBox()).not.toBeNull()
      const before = await board.boundingBox()
      await page.mouse.move(before!.x + before!.width / 2, before!.y + 60)
      await page.mouse.wheel(0, 400)
      if (await page.evaluate(() => document.documentElement.scrollHeight > innerHeight)) {
        await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0)
      }
      expect(await board.evaluate(el => [el.scrollTop, el.scrollLeft, el.scrollHeight - el.clientHeight, el.scrollWidth - el.clientWidth])).toEqual([0, 0, 0, 0])
      expect(before!.x + before!.width).toBeGreaterThan(width - 60)
    }
  })
}

test('probe a divider, change resistance, undo and redo, then drive a digital pin', async ({ page }) => {
  await page.goto('/#/workbench?circuit=divider')
  const meter = page.locator('.meter-readings')
  await expect(meter).toContainText('2.50 V')
  await page.getByRole('button', {name: /resistor from hole g6/i}).press('Enter')
  await page.getByRole('combobox', { name: 'Resistance', exact: true }).selectOption('1000')
  await expect(meter).toContainText('0.45 mA')
  await page.getByRole('button', {name: 'Undo'}).click()
  await expect(meter).toContainText('2.50 V')
  await page.getByRole('button', {name: 'Redo'}).click()
  await expect(meter).toContainText('4.55 V')
  await page.getByRole('combobox', { name: 'Circuit', exact: true }).selectOption('led-test')
  await page.getByRole('combobox', { name: 'D13', exact: true }).selectOption('HIGH')
  await expect(meter).toContainText('13.63 mA')
  await page.getByRole('combobox', { name: 'D13', exact: true }).selectOption('LOW')
  await expect(meter).toContainText('0.00 mA')
})

test('focus mode gives the workspace the full screen and Escape restores navigation', async ({ page }) => {
  await page.goto('/#/projects/blink-led')
  await page.getByRole('button', {name: 'Focus workspace'}).click()
  await expect(page.locator('.header')).toBeHidden()
  expect(await page.locator('.ide').boundingBox()).toMatchObject({ x: 0, y: 0, ...page.viewportSize() })
  await page.keyboard.press('Escape')
  await expect(page.locator('.header')).toBeVisible()
})
