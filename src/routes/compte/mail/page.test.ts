import { page } from 'vitest/browser'
import { render } from 'vitest-browser-svelte'
import { expect, test, vi } from 'vitest'
import { authClientMock, fails, succeeds } from '#test/authClient.ts'
import Page from './+page.svelte'

vi.mock('#lib/account/client.ts', () => ({ authClient: authClientMock }))

async function changeEmail() {
  await render(Page)
  await page.getByLabelText('Ton nouveau mail').fill(' camille@example.org ')
  await page.getByRole('button', { name: 'Changer mon mail' }).click()
}

test('asks the current address to approve the new one', async () => {
  authClientMock.changeEmail.mockImplementation(succeeds)
  await changeEmail()
  await expect
    .element(page.getByRole('status'))
    .toHaveTextContent(
      "On t'a envoyé un lien à ton adresse actuelle : ouvre-le pour confirmer. Un second lien arrivera ensuite sur la nouvelle.",
    )
  expect(authClientMock.changeEmail).toHaveBeenCalledWith({ newEmail: 'camille@example.org', callbackURL: '/' })
  await expect.element(page.getByRole('button', { name: 'Changer mon mail' })).not.toBeInTheDocument()
  await expect.element(page.getByRole('link', { name: 'Retour à mon compte' })).toHaveAttribute('href', '/compte')
})

test('says when the mail could not be changed', async () => {
  authClientMock.changeEmail.mockImplementation(() => fails(400))
  await changeEmail()
  await expect
    .element(page.getByRole('alert'))
    .toHaveTextContent("Ton mail n'a pas pu être changé. Vérifie l'adresse et ta connexion, puis réessaie.")
})
