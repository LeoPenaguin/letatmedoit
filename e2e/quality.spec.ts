// Accessibility and search-engine checks on every screen someone without an account can open. The screens behind an
// account get their axe check in account.spec.ts and settings.spec.ts.
import { expect, test, type Page } from '@playwright/test'
import { expectNoWcagViolation, expectNothingMoving, expectReflowAt320, expectVisibleFocusOnEveryTabStop } from './a11y'

const SCREENS = [
  '/',
  '/recu/nouveau',
  '/export',
  '/annee/2025',
  '/compte/connexion',
  '/compte/creer',
  '/compte/mot-de-passe-oublie',
]

async function open(page: Page, path: string) {
  await page.goto(path)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
}

for (const path of SCREENS) {
  test(`has no WCAG 2.2 AA nor best-practice violation on ${path}`, async ({ page }) => {
    await open(page, path)
    await expectNoWcagViolation(page)
  })

  test(`shows the focus on every tab stop of ${path}`, async ({ page, browserName }) => {
    await open(page, path)
    await expectVisibleFocusOnEveryTabStop(page, browserName)
  })

  test(`reflows at 320 pixels wide on ${path}`, async ({ page }) => {
    await open(page, path)
    await expectReflowAt320(page)
  })

  test(`has a single main title and a title of its own on ${path}`, async ({ page }) => {
    await open(page, path)
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
    await expect(page).toHaveTitle(/^.+L'État me doit$/u)
  })
}

test('keeps every screen title different', async ({ page }) => {
  const titles = new Set<string>()
  for (const path of SCREENS) {
    await open(page, path)
    titles.add(await page.title())
  }
  expect(titles.size).toBe(SCREENS.length)
})

test('stops every animation when reduced motion is asked for', async ({ page }) => {
  await open(page, '/')
  await expectNothingMoving(page)
})

test('describes the app to search engines and link previews, in French', async ({ page }) => {
  await open(page, '/')
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr')
  const description = await page.locator('meta[name="description"]').getAttribute('content')
  expect(description?.length).toBeGreaterThanOrEqual(70)
  expect(description?.length).toBeLessThanOrEqual(160)
  for (const property of ['og:title', 'og:description', 'og:type', 'og:locale', 'og:site_name']) {
    await expect(page.locator(`meta[property="${property}"]`)).toHaveAttribute('content', /.+/u)
  }
  const structured = await page.locator('script[type="application/ld+json"]').textContent()
  expect(JSON.parse(structured ?? '')).toMatchObject({ '@type': 'WebApplication', inLanguage: 'fr' })
})

test('tells what the app does even without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false })
  const page = await context.newPage()
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1, name: "L'État me doit" })).toBeVisible()
  await context.close()
})

test('keeps search engines away from the screens of a person', async ({ request }) => {
  const robots = await (await request.get('/robots.txt')).text()
  for (const path of ['/compte/', '/recu/', '/annee/', '/export']) expect(robots).toContain(`Disallow: ${path}`)
})
