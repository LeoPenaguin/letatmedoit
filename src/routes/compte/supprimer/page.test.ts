import { page } from 'vitest/browser'
import { render } from 'vitest-browser-svelte'
import { expect, test, vi } from 'vitest'
import { goto } from '$app/navigation'
import { authClientMock, fails, succeeds } from '#test/authClient.ts'
import { signInWithGoogle } from '#lib/account/client.ts'
import { getAccountKey, setAccountKey } from '#lib/sync/accountKey.ts'
import Page from './+page.svelte'

vi.mock('$app/navigation', () => ({ goto: vi.fn() }))
vi.mock('#lib/account/client.ts', () => ({ authClient: authClientMock, signInWithGoogle: vi.fn() }))

async function deleteAccount() {
  await render(Page, { props: { data: { email: 'camille@example.org', hasPassword: true }, params: {} } })
  await page.getByLabelText('Ton mot de passe, pour confirmer').fill('un mot de passe solide')
  await page.getByRole('button', { name: 'Supprimer mon compte' }).click()
}

test('deletes the account with its password, forgets the key and goes back home', async () => {
  setAccountKey(new Uint8Array(32))
  authClientMock.deleteUser.mockImplementation(succeeds)
  await deleteAccount()
  await vi.waitFor(() => expect(goto).toHaveBeenCalledWith('/'))
  expect(authClientMock.deleteUser).toHaveBeenCalledWith({ password: 'un mot de passe solide' })
  expect(getAccountKey()).toBeUndefined()
})

test('says that the receipts on the devices stay, and offers to keep the account', async () => {
  await render(Page, { props: { data: { email: 'camille@example.org', hasPassword: true }, params: {} } })
  await expect.element(page.getByText('tu peux continuer sans compte', { exact: false })).toBeVisible()
  await expect.element(page.getByRole('link', { name: 'Garder mon compte' })).toHaveAttribute('href', '/')
})

test('says when the password is wrong', async () => {
  authClientMock.deleteUser.mockImplementation(() => fails(400, 'INVALID_PASSWORD'))
  await deleteAccount()
  await expect.element(page.getByRole('alert')).toHaveTextContent('Mot de passe incorrect.')
})

test('says when the deletion failed for another reason', async () => {
  authClientMock.deleteUser.mockImplementation(() => fails(500))
  await deleteAccount()
  await expect
    .element(page.getByRole('alert'))
    .toHaveTextContent("Ton compte n'a pas pu être supprimé. Vérifie ta connexion, puis réessaie.")
})

const renderWithGoogle = () =>
  render(Page, { props: { data: { email: 'camille@example.org', hasPassword: false }, params: {} } })

test('deletes an account made with Google without asking for a password', async () => {
  authClientMock.deleteUser.mockImplementation(succeeds)
  await renderWithGoogle()
  await expect.element(page.getByLabelText('Ton mot de passe, pour confirmer')).not.toBeInTheDocument()
  await page.getByRole('button', { name: 'Supprimer mon compte' }).click()
  await vi.waitFor(() => expect(goto).toHaveBeenCalledWith('/'))
  expect(authClientMock.deleteUser).toHaveBeenLastCalledWith({})
})

test('asks an account made with Google to sign in again when its sign-in is too old', async () => {
  authClientMock.deleteUser.mockImplementation(() => fails(400, 'SESSION_EXPIRED'))
  vi.mocked(signInWithGoogle).mockResolvedValue('')
  await renderWithGoogle()
  await page.getByRole('button', { name: 'Supprimer mon compte' }).click()
  await expect
    .element(page.getByRole('alert'))
    .toHaveTextContent("Pour confirmer que c'est bien toi, reconnecte-toi avec Google, puis reviens ici.")
  await page.getByRole('button', { name: 'Me reconnecter avec Google' }).click()
  expect(signInWithGoogle).toHaveBeenCalledWith('/compte/supprimer')
})
