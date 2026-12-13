import { expect, test } from '@playwright/test'
import { expectNoWcagViolation } from './a11y'

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-13T12:00:00'))
})

test('adds a receipt without an account and sees what to claim', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Ajouter un reçu' }).click()
  await page.getByLabel('Ton reçu : photo, PDF ou capture').setInputFiles({
    name: 'recu.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('%PDF-1.7'),
  })
  await page.getByLabel('Organisme').fill('Restos du cœur')
  await page.getByLabel('Montant du don, en euros').fill('80')
  await page.getByLabel('Date du don').fill('2023-12-01')
  await page.getByRole('radio', { name: 'Aide aux personnes en difficulté (75 %)' }).check()
  await page.getByRole('button', { name: 'Enregistrer' }).click()

  await expect(page.getByRole('heading', { level: 2, name: 'Dons 2023' })).toBeVisible()
  await expect(page.getByText("Tu peux encore le réclamer jusqu'au 31 décembre 2026.")).toBeVisible()
  await expect(page.getByText('Case 7UD : 80,00 €')).toBeVisible()

  await page.getByRole('button', { name: "J'ai déclaré ces dons" }).click()
  await expect(page.getByText('Déclaré. Garde tes reçus en cas de contrôle.')).toBeVisible()

  // Kept on the device: still there after a reload.
  await page.reload()
  await expect(page.getByRole('heading', { level: 2, name: 'Dons 2023' })).toBeVisible()
})

test('has no WCAG 2.2 AA violation on the receipt form', async ({ page }) => {
  await page.goto('/recu/nouveau')
  await expect(page.getByRole('heading', { level: 1, name: 'Ajoute un reçu' })).toBeVisible()
  await expectNoWcagViolation(page)
})

test('has no WCAG 2.2 AA violation on a recap with a year to claim', async ({ page }) => {
  await page.goto('/recu/nouveau')
  await page.getByLabel('Organisme').fill('Croix-Rouge')
  await page.getByLabel('Montant du don, en euros').fill('30')
  await page.getByLabel('Date du don').fill('2024-04-01')
  await page.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(page.getByRole('heading', { level: 2, name: 'Dons 2024' })).toBeVisible()
  await expectNoWcagViolation(page)
})
