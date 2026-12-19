import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
import { expectNoWcagViolation } from './a11y'

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-13T12:00:00'))
})

test('adds a receipt without an account and sees what to claim', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Remplir un reçu à la main' }).click()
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
  await expect(page.getByRole('region', { name: 'Dons 2023' }).getByText('Case 7UD', { exact: true })).toBeVisible()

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

test('corrects then deletes a receipt', async ({ page }) => {
  await page.goto('/recu/nouveau')
  await page.getByLabel('Organisme').fill('WWF')
  await page.getByLabel('Montant du don, en euros').fill('25')
  await page.getByLabel('Date du don').fill('2026-05-10')
  await page.getByRole('button', { name: 'Enregistrer' }).click()

  await page.getByRole('link', { name: 'WWF' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Modifie ton reçu' })).toBeVisible()
  await expectNoWcagViolation(page)
  await page.getByLabel('Montant du don, en euros').fill('40')
  await page.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(page.getByText('40,00 €', { exact: true })).toBeVisible()

  await page.getByRole('link', { name: 'WWF' }).click()
  page.once('dialog', (dialog) => void dialog.accept())
  await page.getByRole('button', { name: 'Supprimer ce reçu' }).click()
  await expect(page.getByRole('heading', { level: 1, name: "Tes dons te rapportent de l'argent." })).toBeVisible()
})

test('fills the form from a PDF receipt', async ({ page }) => {
  await page.goto('/recu/nouveau')
  await page
    .getByLabel('Ton reçu : photo, PDF ou capture')
    .setInputFiles('src/test/receipts/cerfa-general-interest.pdf')
  await expect(page.getByRole('status')).toHaveText(
    "J'ai prérempli ce que j'ai lu sur ton reçu : vérifie avant d'enregistrer.",
  )
  await expect(page.getByLabel('Organisme')).toHaveValue('Association Les Amis du Square')
  await expect(page.getByLabel('Montant du don, en euros')).toHaveValue('50,00')
  await expect(page.getByLabel('Date du don')).toHaveValue('2026-03-12')
  await expectNoWcagViolation(page)
})

test('fills the form from a photo of a receipt', async ({ page }) => {
  test.slow() // text recognition takes a few seconds
  await page.goto('/recu/nouveau')
  await page
    .getByLabel('Ton reçu : photo, PDF ou capture')
    .setInputFiles('src/test/receipts/screenshot-persons-in-need.png')
  await expect(page.getByRole('status')).toHaveText(
    "J'ai prérempli ce que j'ai lu sur ton reçu : vérifie avant d'enregistrer.",
    {
      timeout: 30_000,
    },
  )
  await expect(page.getByLabel('Organisme')).toHaveValue('Les Paniers Solidaires')
  await expect(page.getByLabel('Montant du don, en euros')).toHaveValue('120,00')
  await expect(page.getByRole('radio', { name: 'Aide aux personnes en difficulté (75 %)' })).toBeChecked()
})

test('opens the file of a receipt, and asks before adding it twice', async ({ page }) => {
  const addReceipt = async () => {
    await page.goto('/recu/nouveau')
    await page
      .getByLabel('Ton reçu : photo, PDF ou capture')
      .setInputFiles('src/test/receipts/cerfa-general-interest.pdf')
    await expect(page.getByLabel('Organisme')).toHaveValue('Association Les Amis du Square')
    await page.getByRole('button', { name: 'Enregistrer' }).click()
  }
  await addReceipt()
  await expect(page.getByText('50,00 €', { exact: true })).toBeVisible()

  // Listened to before the click: a dialog nobody listens to yet is dismissed by Playwright at once.
  const asked = page.waitForEvent('dialog')
  await addReceipt()
  const dialog = await asked
  expect(dialog.message()).toMatch(/^Tu as déjà enregistré ce reçu : Association Les Amis du Square/u)
  await dialog.dismiss()
  await expect(page.getByRole('heading', { level: 1, name: 'Ajoute un reçu' })).toBeVisible()

  await page.goto('/')
  await page.getByRole('link', { name: /^Association Les Amis du Square/u }).click()
  const link = page.getByRole('link', { name: 'Ouvrir ton reçu' })
  await expect(link).toHaveAttribute('href', /^blob:/u)
  // A new tab opens; headless Chromium has no PDF viewer and downloads the file instead, so only the tab is checked.
  const popup = page.waitForEvent('popup')
  await link.click()
  await popup
})

test('reads a receipt dropped on the zone', async ({ page }) => {
  await page.goto('/recu/nouveau')
  const bytes = (await readFile('src/test/receipts/cerfa-general-interest.pdf')).toString('base64')
  const dataTransfer = await page.evaluateHandle((base64) => {
    const transfer = new DataTransfer()
    const content = Uint8Array.from(atob(base64), (character) => character.charCodeAt(0))
    transfer.items.add(new File([content], 'recu.pdf', { type: 'application/pdf' }))
    return transfer
  }, bytes)
  await page.getByRole('group', { name: 'Dépôt du reçu' }).dispatchEvent('drop', { dataTransfer })
  await expect(page.getByLabel('Organisme')).toHaveValue('Association Les Amis du Square', { timeout: 30_000 })
})

test('guides the claim of a forgotten year, step by step', async ({ page }) => {
  await page.goto('/recu/nouveau')
  await page.getByLabel('Organisme').fill('Les Paniers Solidaires')
  await page.getByLabel('Montant du don, en euros').fill('40')
  await page.getByLabel('Date du don').fill('2025-11-20')
  await page.getByRole('button', { name: 'Enregistrer' }).click()

  await page.getByRole('link', { name: 'Comment faire, pas à pas' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Déclarer tes dons 2025, pas à pas' })).toBeVisible()
  await expect(page.getByRole('blockquote')).toContainText('case 7UF : 40,00 €')
  await expectNoWcagViolation(page)
})

test('exports the receipts in a .zip, and a recap to print', async ({ page }) => {
  await page.goto('/recu/nouveau')
  await page.getByLabel('Ton reçu : photo, PDF ou capture').setInputFiles({
    name: 'recu.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('%PDF-1.7'),
  })
  await page.getByLabel('Organisme').fill('Les Paniers Solidaires')
  await page.getByLabel('Montant du don, en euros').fill('40')
  await page.getByLabel('Date du don').fill('2025-11-20')
  await page.getByRole('button', { name: 'Enregistrer' }).click()

  await page.getByRole('link', { name: 'Exporter mes reçus' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Exporter tes reçus' })).toBeVisible()
  await expectNoWcagViolation(page)
  await expect(page.getByRole('cell', { name: 'Les Paniers Solidaires' })).toBeVisible()

  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Télécharger mes reçus (.zip)' }).click()
  expect((await download).suggestedFilename()).toBe('recus-letatmedoit.zip')

  // On paper, only the recap: no bar, no buttons.
  await page.emulateMedia({ media: 'print' })
  await expect(page.getByRole('button', { name: 'Télécharger mes reçus (.zip)' })).toBeHidden()
  await expect(page.getByRole('link', { name: "L'État me doit" })).toBeHidden()
  await expect(page.getByRole('heading', { level: 3, name: 'Dons 2025' })).toBeVisible()
})

test('drops several receipts at once, then checks each draft', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Ajoute tes reçus').setInputFiles([
    {
      name: 'amis.pdf',
      mimeType: 'application/pdf',
      buffer: await readFile('src/test/receipts/cerfa-general-interest.pdf'),
    },
    { name: 'abime.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.7') },
  ])
  await expect(page.getByText('2 brouillons créés : vérifie-les avant de les enregistrer.')).toBeVisible({
    timeout: 30_000,
  })
  await expect(page.getByRole('heading', { level: 2, name: 'À vérifier (2)' })).toBeVisible()
  await expectNoWcagViolation(page)

  await page.getByRole('link', { name: 'Association Les Amis du Square' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Vérifie ton reçu' })).toBeVisible()
  await expectNoWcagViolation(page)
  await page.getByRole('button', { name: 'Enregistrer' }).click()

  await expect(page.getByRole('heading', { level: 2, name: 'Dons 2026' })).toBeVisible()
  await expect(page.getByRole('heading', { level: 2, name: 'À vérifier (1)' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Organisme à compléter' })).toBeVisible()
})
