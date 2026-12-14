import { expect, test, type Page } from '@playwright/test'
import { expectNoWcagViolation } from './a11y.ts'
import { linkInLastMailTo, PASSWORD } from './mail.ts'

const SECRET_CODE = 'ma phrase secrète à moi'

async function createAccount(page: Page, email: string) {
  await page.goto('/compte/creer')
  await page.getByLabel('Ton mail').fill(email)
  await page.getByLabel('Ton mot de passe').fill(PASSWORD)
  await page.getByRole('button', { name: 'Créer mon compte' }).click()
  await expect(page.getByRole('status')).toContainText(email)
  await page.goto(await linkInLastMailTo(email))
  await page.getByLabel('Ton code secret').fill(SECRET_CODE)
  await page.getByLabel('Retape-le').fill(SECRET_CODE)
  await page.getByRole('button', { name: 'Continuer' }).click()
  await page.getByLabel("J'ai noté ma clé de secours dans un endroit sûr.").check()
  await page.getByRole('button', { name: 'Continuer' }).click()
}

async function signIn(page: Page, email: string) {
  await page.goto('/')
  await page.getByRole('link', { name: 'Retrouver mes reçus sur tous mes appareils' }).click()
  await page.getByLabel('Ton mail').fill(email)
  await page.getByLabel('Ton mot de passe').fill(PASSWORD)
  await page.getByRole('button', { name: 'Me connecter' }).click()
}

async function unlock(page: Page) {
  await page.getByLabel('Ton code secret').fill(SECRET_CODE)
  await page.getByRole('button', { name: 'Ouvrir mes reçus' }).click()
}

test('finds on a second device the receipt added on the first, never sent in clear', async ({ browser, page }) => {
  test.slow() // Argon2id, and two devices
  const email = `${crypto.randomUUID()}@example.org`
  const bodies: string[] = []
  page.on('request', (request) => {
    bodies.push(request.postData() ?? '')
  })

  await createAccount(page, email)
  await expect(page.getByRole('status')).toHaveText('Tes reçus sont à jour sur tous tes appareils.')
  await expectNoWcagViolation(page)
  // By the link, not by goto: a reload forgets the account key, as it should.
  await page.getByRole('link', { name: 'Ajouter un reçu' }).click()
  await page.getByLabel('Organisme').fill('Les Amis du Square')
  await page.getByLabel('Montant du don, en euros').fill('80')
  await page.getByLabel('Date du don').fill('2026-03-12')
  await page.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(page.getByRole('status')).toHaveText('Tes reçus sont à jour sur tous tes appareils.')
  expect(bodies.join('\n')).not.toContain('Les Amis du Square')

  // Another device: an empty browser.
  const other = await (await browser.newContext()).newPage()
  await signIn(other, email)
  await unlock(other)
  await expect(other.getByText('80,00 € donnés')).toBeVisible()
  await other.getByText('1 reçu', { exact: true }).click()
  await expect(other.getByRole('link', { name: /^Les Amis du Square/u })).toBeVisible()

  await other.getByRole('button', { name: 'Me déconnecter' }).click()
  await expect(other.getByRole('link', { name: 'Retrouver mes reçus sur tous mes appareils' })).toBeVisible()

  // The first device deletes the account: its receipts stay, the account is gone.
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
