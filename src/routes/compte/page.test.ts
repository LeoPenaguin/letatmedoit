import { page } from 'vitest/browser'
import { render } from 'vitest-browser-svelte'
import { expect, test } from 'vitest'
import Page from './+page.svelte'

test('leads to each setting of the account, and back to the receipts', async () => {
  await render(Page)
  await expect.element(page.getByRole('heading', { level: 1, name: 'Ton compte' })).toBeVisible()
  const links = {
    'Changer mon mail': '/compte/mail',
    'Changer mon mot de passe': '/compte/mot-de-passe',
    'Supprimer mon compte': '/compte/supprimer',
    'Retour à mes reçus': '/',
  }
  for (const [name, href] of Object.entries(links)) {
    await expect.element(page.getByRole('link', { name })).toHaveAttribute('href', href)
  }
})
