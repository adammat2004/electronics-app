import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { COURSE, CONCEPTS } from '../src/content/path'
import { TRACKS, trackHref } from '../src/content/tracks'

const links = [
  '/', '/paths', ...TRACKS.map(trackHref), '/projects', '/theory', '/workbench', '/glossary',
  ...COURSE.map(project => project.href), ...CONCEPTS.map(lesson => lesson.href),
]
test.describe.configure({ mode: 'parallel' })

for (const width of [320, 390, 768, 1024, 1100, 1366]) {
  test(`all pages fit the viewport at ${width}px`, async ({ page }) => {
    test.setTimeout(120000)
    const errors: string[] = []
    page.on('pageerror', e => errors.push(e.message))
    await page.setViewportSize({ width, height: 820 })
    for (const link of links) {
      await test.step(link, async () => {
        // A distinct document URL ensures each lazy route loads from a fresh page.
        await page.goto('/?check=' + encodeURIComponent(link) + '#' + link)
        await expect(page.locator('main h1').first()).toBeVisible()
        expect.soft(await page.locator('main h1').first().textContent(), link).not.toContain('not found')
        const issues = await page.evaluate(async () => {
          await document.fonts.ready
          const extra = document.body.scrollWidth - innerWidth
          if (extra <= 1) return null
          return {
            extra,
            overflow: Array.from(document.querySelectorAll('main *'))
              .filter(el => el.getBoundingClientRect().right > innerWidth + 1)
              .slice(0, 5).map(el => el.tagName + '.' + el.getAttribute('class')),
          }
        })
        expect.soft(issues, link).toBeNull()
      })
    }
    expect(errors).toEqual([])
  })
}

for (let part = 0; part < 4; part++) test(`every step of every lesson fits a phone and a small laptop, part ${part + 1}`, async ({ page }) => {
  test.setTimeout(120000)
  const view = page.locator('.lesson-view')
  for (const lesson of CONCEPTS.filter((_, i) => i % 4 === part)) {
    await page.goto('/?fit=' + lesson.id + '#' + lesson.href + '?step=1')
    const steps = Number((await view.getAttribute('aria-label'))!.split(' of ')[1])
    for (let step = 1; step <= steps; step++) {
      await page.goto('/?fit=' + lesson.id + '#' + lesson.href + '?step=' + step)
      await expect(view).toHaveAttribute('aria-label', `Step ${step} of ${steps}`)
      for (const width of [360, 1100]) {
        await page.setViewportSize({ width, height: 760 })
        expect.soft(await page.evaluate(() => document.body.scrollWidth - innerWidth), `${lesson.id} step ${step} at ${width}px`).toBeLessThanOrEqual(1)
      }
    }
  }
})

for (const url of ['/', '/paths', '/paths/electrical-engineer', '/theory/multimeter', '/theory/bench-safety', '/theory/schematics', '/theory/ohms-law', '/theory/breadboard', '/theory/series-parallel', '/theory/digital-pins', '/theory/pullups', '/theory/pwm', '/theory/dividers', '/theory/analog-read', '/theory/power', '/theory/capacitors', '/theory/millis', '/theory/interrupts', '/theory/binary', '/theory/logic-gates', '/theory/transistors', '/theory/motor-power', '/theory/i2c-spi', '/theory/datasheets', '/theory/wifi-boards', '/pi/arduino-vs-pi', '/pi/python-gpio', '/pi/serial', '/theory/rectifiers', '/theory/regulators', '/theory/code-variables', '/theory/python-basics', '/paths/foundations', '/paths/edge-ai-engineer', '/theory/command-line?step=2', '/theory/ip-addresses?step=3', '/theory/uart?step=3', '/theory/fpgas?step=3', '/theory/modulation?step=5', '/theory/brushless-motors?step=3', '/theory/training-data?step=3', '/projects/pi-server', '/projects/chip-designer', '/projects/car-network', '/projects/drone-hover', '/projects/busy-oven', '/projects/radio-link', '/projects/pulse-monitor', '/projects/launch-countdown', '/projects/guessing-game', '/theory/transformers', '/theory/pixel-displays', '/theory/h-bridges', '/theory/flip-flops', '/theory/feedback', '/theory/web-requests', '/theory/ohms-law?step=2', '/theory/ohms-law?step=3', '/theory/ohms-law?step=6', '/theory/ohms-law?step=7', '/theory/code-loops?step=5', '/theory/python-basics?step=3', '/theory/multimeter?step=3', '/theory/bench-safety?step=4', '/theory/pullups?step=3', '/theory/pwm?step=5', '/theory/datasheets?step=3', '/theory/i2c-spi?step=5', '/theory/wifi-boards?step=2', '/theory/web-requests?step=3', '/theory/pixel-displays?step=3', '/theory/flip-flops?step=3', '/pi/serial?step=2', '/pi/arduino-vs-pi?step=3', '/pi/python-gpio?step=3', '/projects/circuit-board', '/projects/steady-arm', '/projects/metronome', '/projects/bit-memory', '/projects/power-grid', '/projects/security-light', '/projects/wifi-lamp', '/projects/rover', '/projects/fault-finder', '/projects/power-supply', '/projects/portable-power', '/projects/circuit-analysis', '/projects', '/projects/blink-led', '/projects/active-filter', '/projects/vision-tracker', '/projects/flashlight', '/workbench']) {
  test(`accessibility checks for ${url}`, async ({ page }) => {
    await page.goto('/#' + url)
    await expect(page.locator('main h1')).toBeVisible()
    await page.evaluate(() => document.fonts.ready)
    const result = await new AxeBuilder({ page }).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
    const violations = result.violations.map(v => ({
      rule: v.id, elements: v.nodes.slice(0,4).map(n => [n.target, n.failureSummary]),
    }))
    expect(violations).toEqual([])
  })
}
