import { expect, test } from '@playwright/test'
import { expectNoWcagViolation } from './a11y.ts'
import { linkInLastMailTo } from './mail.ts'
import { createAccount, signIn, unlock } from './session.ts'

const NEW_PASSWORD = 'un tout autre mot de passe'

test('changes the password, then the mail, and signs in with both', async ({ page }) => {
  test.slow() // Argon2id, and four mails
  const email = `${crypto.randomUUID()}@example.org`
  const newEmail = `${crypto.randomUUID()}@example.org`
  await createAccount(page, email)

  await page.getByRole('link', { name: `Mon compte : ${email}` }).click()
  await page.getByRole('link', { name: 'Changer mon mot de passe' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Changer ton mot de passe' })).toBeVisible()
  await expectNoWcagViolation(page)
  await page.getByLabel('Ton mot de passe actuel').fill('un mot de passe solide')
  await page.getByLabel('Ton nouveau mot de passe').fill(NEW_PASSWORD)
  await page.getByRole('button', { name: 'Changer mon mot de passe' }).click()
  await expect(page.getByRole('status')).toHaveText(
    "C'est fait. Sur tes autres appareils, reconnecte-toi avec ton nouveau mot de passe.",
  )

  await page.getByRole('link', { name: 'Retour à mon compte' }).click()
  await page.getByRole('link', { name: 'Changer mon mail' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Changer ton mail' })).toBeVisible()
  await expectNoWcagViolation(page)
  await page.getByLabel('Ton nouveau mail').fill(newEmail)
  await page.getByRole('button', { name: 'Changer mon mail' }).click()
  await expect(page.getByRole('status')).toContainText('ton adresse actuelle')

  // Each link leads home: waited for, so that the next navigation does not cut its loading short.
  const home = page.getByRole('heading', { level: 1, name: /^Tes dons/u })
  await page.goto(await linkInLastMailTo(email)) // the current address approves
  await expect(home).toBeVisible()
  await page.goto(await linkInLastMailTo(newEmail)) // the new one is checked
  await expect(home).toBeVisible()

  const other = await (await page.context().browser()?.newContext())?.newPage()
  if (!other) throw new Error('No second device')
  await signIn(other, newEmail, NEW_PASSWORD)
  await unlock(other)
  await expect(other.getByRole('region', { name: 'Ton compte' }).getByRole('status')).toHaveText(
    'Tes reçus sont à jour sur tous tes appareils.',
  )
})
