import { expect, test } from '@playwright/test'
import { expectNoWcagViolation } from './a11y.ts'
import { PASSWORD } from './mail.ts'
import { createAccount, signIn, unlock } from './session.ts'

test('finds on a second device the receipt added on the first, never sent in clear', async ({ browser, page }) => {
  test.slow() // Argon2id, and two devices
  const email = `${crypto.randomUUID()}@example.org`
  const bodies: string[] = []
  page.on('request', (request) => {
    bodies.push(request.postData() ?? '')
  })

  await createAccount(page, email)
  await expect(page.getByRole('region', { name: 'Ton compte' }).getByRole('status')).toHaveText(
    'Tes reçus sont à jour sur tous tes appareils.',
  )
  await expectNoWcagViolation(page)
  // By the link, not by goto: a reload forgets the account key, as it should.
  await page.getByRole('link', { name: 'Ajouter un reçu' }).click()
  await page.getByLabel('Organisme').fill('Les Amis du Square')
  await page.getByLabel('Montant du don, en euros').fill('80')
  await page.getByLabel('Date du don').fill('2026-03-12')
  await page.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(page.getByRole('region', { name: 'Ton compte' }).getByRole('status')).toHaveText(
    'Tes reçus sont à jour sur tous tes appareils.',
  )
  expect(bodies.join('\n')).not.toContain('Les Amis du Square')

  // Another device: an empty browser.
  const other = await (await browser.newContext()).newPage()
  await signIn(other, email)
  await unlock(other)
  await expect(other.getByText('80,00 € donnés')).toBeVisible()
  await other.getByText('1 reçu', { exact: true }).click()
  await expect(other.getByRole('link', { name: /^Les Amis du Square/u })).toBeVisible()

  // A reload forgets the account key, not the sign-in: the home screen says so and asks for the secret code.
  await other.reload()
  await expect(other.getByRole('link', { name: `Mon compte : ${email}` })).toBeVisible()
  await expect(other.getByRole('link', { name: 'Taper mon code secret' })).toBeVisible()
  await expectNoWcagViolation(other)

  await other.getByRole('link', { name: `Mon compte : ${email}` }).click()
  await expect(other.getByText(email)).toBeVisible()
  await other.getByRole('button', { name: 'Me déconnecter' }).click()
  await expect(other.getByRole('link', { name: 'Retrouver mes reçus sur tous mes appareils' })).toBeVisible()

  // The first device deletes the account: its receipts stay, the account is gone.
  await page.getByRole('link', { name: `Mon compte : ${email}` }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Ton compte' })).toBeVisible()
  await expectNoWcagViolation(page)
  await page.getByRole('link', { name: 'Supprimer mon compte' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Supprimer ton compte' })).toBeVisible()
  await expectNoWcagViolation(page)
  await page.getByLabel('Ton mot de passe, pour confirmer').fill(PASSWORD)
  await page.getByRole('button', { name: 'Supprimer mon compte' }).click()
  await expect(page.getByRole('link', { name: 'Retrouver mes reçus sur tous mes appareils' })).toBeVisible()
  await expect(page.getByText('80,00 € donnés')).toBeVisible()
  await signIn(other, email)
  await expect(other.getByRole('alert')).toHaveText('Mail ou mot de passe incorrect.')
})
