import { page } from 'vitest/browser'
import { render } from 'vitest-browser-svelte'
import { expect, test, vi } from 'vitest'
import { authClientMock, fails, succeeds } from '#test/authClient.ts'
import Page from './+page.svelte'
import type * as clientModule from '#lib/account/client.ts'

vi.mock('#lib/account/client.ts', async (importOriginal) => ({
  ...(await importOriginal<typeof clientModule>()),
  authClient: authClientMock,
}))

async function signUp() {
  await render(Page)
  await page.getByLabelText('Ton mail').fill(' camille@example.org ')
  await page.getByLabelText('Ton mot de passe').fill('un mot de passe solide')
  await page.getByRole('button', { name: 'Créer mon compte' }).click()
}

test('creates the account, then asks to check the mail', async () => {
  authClientMock.signUp.email.mockImplementation(succeeds)
  await signUp()
  await expect
    .element(page.getByRole('status'))
    .toHaveTextContent(
      "C'est presque fini : clique sur le lien qu'on vient d'envoyer à camille@example.org pour confirmer ton adresse.",
    )
  expect(authClientMock.signUp.email).toHaveBeenCalledWith({
    email: 'camille@example.org',
    password: 'un mot de passe solide',
    name: '',
    callbackURL: '/compte/code-secret',
  })
  await expect.element(page.getByRole('button', { name: 'Créer mon compte' })).not.toBeInTheDocument()
})

test('says when the address already has an account', async () => {
  authClientMock.signUp.email.mockImplementation(() => fails(422))
  await signUp()
  await expect.element(page.getByRole('alert')).toHaveTextContent('Un compte existe déjà avec ce mail : connecte-toi.')
})
