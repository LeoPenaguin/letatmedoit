import { page } from 'vitest/browser'
import { render } from 'vitest-browser-svelte'
import { expect, test, vi } from 'vitest'
import { authClientMock, fails, succeeds } from '#test/authClient.ts'

const state = vi.hoisted(() => ({ page: { url: new URL('http://localhost/compte/nouveau-mot-de-passe?token=abc') } }))
vi.mock('$app/state', () => state)
vi.mock('#lib/account/client.ts', () => ({ authClient: authClientMock }))

const renderWith = async (search: string) => {
  state.page.url = new URL(`http://localhost/compte/nouveau-mot-de-passe${search}`)
  vi.resetModules()
  const { default: Page } = await import('./+page.svelte')
  return render(Page)
}

async function reset() {
  await renderWith('?token=abc')
  await page.getByLabelText('Ton nouveau mot de passe').fill('un nouveau mot de passe')
  await page.getByRole('button', { name: 'Enregistrer' }).click()
}

test('sets the new password with the token of the mail', async () => {
  authClientMock.resetPassword.mockImplementation(succeeds)
  await reset()
  await expect
    .element(page.getByRole('status'))
    .toHaveTextContent("C'est fait : connecte-toi avec ton nouveau mot de passe.")
  expect(authClientMock.resetPassword).toHaveBeenCalledWith({ newPassword: 'un nouveau mot de passe', token: 'abc' })
  await expect.element(page.getByRole('link', { name: 'Me connecter' })).toHaveAttribute('href', '/compte/connexion')
})

test('offers a new link when the token is refused', async () => {
  authClientMock.resetPassword.mockImplementation(() => fails(400))
  await reset()
  await expect.element(page.getByRole('alert')).toHaveTextContent("Ce lien n'est plus valable : demande-en un nouveau.")
  await expect.element(page.getByRole('link', { name: 'Demander un nouveau lien' })).toBeVisible()
})

test('offers a new link right away when the mail link was too old', async () => {
  await renderWith('?error=INVALID_TOKEN')
  await expect.element(page.getByRole('alert')).toHaveTextContent("Ce lien n'est plus valable : demande-en un nouveau.")
  await expect.element(page.getByRole('button', { name: 'Enregistrer' })).not.toBeInTheDocument()
})
