import { expect, test } from '@playwright/test'
import { expectNoWcagViolation } from './a11y'

test('shows the app name on the home page', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1, name: "Tes dons te rapportent de l'argent." })).toBeVisible()
})

test('has no WCAG 2.2 AA violation on the home page', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expectNoWcagViolation(page)
})
