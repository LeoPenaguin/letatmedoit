import { page } from 'vitest/browser'
import { render } from 'vitest-browser-svelte'
import { expect, test, vi } from 'vitest'
import { authClientMock, fails, succeeds } from '#test/authClient.ts'
import Page from './+page.svelte'

vi.mock('#lib/account/client.ts', () => ({ authClient: authClientMock }))

async function changePassword() {
  await render(Page)
  await page.getByLabelText('Ton mot de passe actuel').fill('un mot de passe solide')
  await page.getByLabelText('Ton nouveau mot de passe').fill('un autre mot de passe')
  await page.getByRole('button', { name: 'Changer mon mot de passe' }).click()
}

test('changes the password and signs the other devices out', async () => {
  authClientMock.changePassword.mockImplementation(succeeds)
  await changePassword()
  await expect
    .element(page.getByRole('status'))
    .toHaveTextContent("C'est fait. Sur tes autres appareils, reconnecte-toi avec ton nouveau mot de passe.")
  expect(authClientMock.changePassword).toHaveBeenCalledWith({
    currentPassword: 'un mot de passe solide',
    newPassword: 'un autre mot de passe',
    revokeOtherSessions: true,
  })
  await expect.element(page.getByRole('link', { name: 'Retour à mon compte' })).toHaveAttribute('href', '/compte')
})

test('says when the current password is wrong', async () => {
  authClientMock.changePassword.mockImplementation(() => fails(400, 'INVALID_PASSWORD'))
  await changePassword()
  await expect.element(page.getByRole('alert')).toHaveTextContent('Mot de passe actuel incorrect.')
})

test('says when the password could not be changed for another reason', async () => {
  authClientMock.changePassword.mockImplementation(() => fails(500))
  await changePassword()
  await expect
    .element(page.getByRole('alert'))
    .toHaveTextContent("Ton mot de passe n'a pas pu être changé. Vérifie ta connexion, puis réessaie.")
})
