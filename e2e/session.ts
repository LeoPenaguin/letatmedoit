// A person with an account, on one device: created, signed in, unlocked.
import { expect, type Page } from '@playwright/test'
import { linkInLastMailTo, PASSWORD } from './mail.ts'

const SECRET_CODE = 'ma phrase secrète à moi'

export async function createAccount(page: Page, email: string) {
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

export async function signIn(page: Page, email: string, password = PASSWORD) {
  await page.goto('/')
  await page.getByRole('link', { name: 'Retrouver mes reçus sur tous mes appareils' }).click()
  await page.getByLabel('Ton mail').fill(email)
  await page.getByLabel('Ton mot de passe').fill(password)
  await page.getByRole('button', { name: 'Me connecter' }).click()
}

export async function unlock(page: Page) {
  await page.getByLabel('Ton code secret').fill(SECRET_CODE)
  await page.getByRole('button', { name: 'Ouvrir mes reçus' }).click()
}
