import AxeBuilder from '@axe-core/playwright'
import { expect, type Page } from '@playwright/test'

// WCAG 2.2 AA, plus axe's best practices (landmarks, heading order, one main, a page title…).
export async function expectNoWcagViolation(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
    .analyze()
  expect(results.violations).toEqual([])
}

// Every control reached with Tab shows where the focus is (WCAG 2.4.7): an outline, or a ring drawn as a shadow.
// WebKit, as Safari, tabs to links only with Alt+Tab.
export async function expectVisibleFocusOnEveryTabStop(page: Page, browserName: string) {
  const key = browserName === 'webkit' ? 'Alt+Tab' : 'Tab'
  const seen = new Set<string>()
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press(key)
    const focus = await page.evaluate(() => {
      const element = document.activeElement
      if (!element || element === document.body) return undefined
      const style = getComputedStyle(element)
      const outlined = style.outlineStyle !== 'none' && Number.parseFloat(style.outlineWidth) >= 2
      return { key: element.outerHTML.slice(0, 120), visible: outlined || style.boxShadow !== 'none' }
    })
    if (!focus || seen.has(focus.key)) break
    seen.add(focus.key)
    expect(focus.visible, `no visible focus on ${focus.key}`).toBe(true)
  }
  expect(seen.size).toBeGreaterThan(0)
}

// At 320 CSS pixels wide (WCAG 1.4.10, a 1280px screen zoomed to 400 %), no text the reader can see runs off the
// screen: nothing to scroll sideways. Decorations hidden from assistive technologies may (the causes wall does).
export async function expectReflowAt320(page: Page) {
  await page.setViewportSize({ width: 320, height: 640 })
  const overflowing = await page.evaluate(() =>
    [...document.querySelectorAll('body *')]
      .filter((element) => !element.closest('[aria-hidden="true"], .sr-only'))
      .filter((element) => [...element.childNodes].some((node) => node.nodeType === 3 && node.textContent?.trim()))
      .filter((element) => {
        const box = element.getBoundingClientRect()
        return box.width > 0 && (box.left < -1 || box.right > innerWidth + 1)
      })
      .map((element) => element.outerHTML.slice(0, 120)),
  )
  expect(overflowing).toEqual([])
}

// With reduced motion asked for (every project of playwright.config.ts asks), nothing keeps moving.
export async function expectNothingMoving(page: Page) {
  await page.waitForTimeout(2500) // longer than the causes wall's swap
  const running = await page.evaluate(
    () => document.getAnimations().filter((animation) => animation.playState === 'running').length,
  )
  expect(running).toBe(0)
}
