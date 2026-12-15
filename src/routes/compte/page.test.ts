import { page } from 'vitest/browser'
import { render } from 'vitest-browser-svelte'
import { expect, test } from 'vitest'
import Page from './+page.svelte'

test('leads to each setting of the account, and back to the receipts', async () => {
  await render(Page, { props: { data: { hasPassword: true }, params: {} } })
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

test('offers no password change to an account made with Google', async () => {
  await render(Page, { props: { data: { hasPassword: false }, params: {} } })
  await expect.element(page.getByRole('link', { name: 'Changer mon mail' })).toBeVisible()
  await expect.element(page.getByRole('link', { name: 'Changer mon mot de passe' })).not.toBeInTheDocument()
})
