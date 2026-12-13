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

async function request() {
  await render(Page)
  await page.getByLabelText('Ton mail').fill('camille@example.org')
  await page.getByRole('button', { name: "M'envoyer un lien" }).click()
}

test('asks for a link, without telling whether the account exists', async () => {
  authClientMock.requestPasswordReset.mockImplementation(succeeds)
  await request()
  await expect
    .element(page.getByRole('status'))
    .toHaveTextContent(
      'Si un compte existe pour camille@example.org, tu vas recevoir un mail avec un lien pour choisir un nouveau mot de passe.',
    )
  expect(authClientMock.requestPasswordReset).toHaveBeenCalledWith({
    email: 'camille@example.org',
    redirectTo: '/compte/nouveau-mot-de-passe',
  })
})

test('says when the request failed', async () => {
  authClientMock.requestPasswordReset.mockImplementation(() => fails(500))
  await request()
  await expect
    .element(page.getByRole('alert'))
    .toHaveTextContent("Ça n'a pas marché. Vérifie ta connexion, puis réessaie.")
})
