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

test('downloads yearly reminders that a calendar can import', async ({ page }) => {
  await page.goto('/')
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Ajouter les rappels à mon calendrier' }).click()
  const file = await download
  expect(file.suggestedFilename()).toBe('rappels-letatmedoit.ics')
  const calendar = await (await file.createReadStream()).toArray()
  expect(Buffer.concat(calendar).toString()).toMatch(
    /^BEGIN:VCALENDAR[\s\S]*RRULE:FREQ=YEARLY[\s\S]*END:VCALENDAR\r\n$/u,
  )
})
