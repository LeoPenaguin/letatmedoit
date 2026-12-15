import { page } from 'vitest/browser'
import { render } from 'vitest-browser-svelte'
import { expect, test, vi } from 'vitest'
import { goto } from '$app/navigation'
import { authClientMock, fails, succeeds } from '#test/authClient.ts'
import { signInWithGoogle } from '#lib/account/client.ts'
import Page from './+page.svelte'
import type * as clientModule from '#lib/account/client.ts'

const state = vi.hoisted(() => ({ page: { url: new URL('http://localhost/compte/connexion') } }))
vi.mock('$app/state', () => state)
vi.mock('$app/navigation', () => ({ goto: vi.fn() }))
vi.mock('#lib/account/client.ts', async (importOriginal) => ({
  ...(await importOriginal<typeof clientModule>()),
  authClient: authClientMock,
  signInWithGoogle: vi.fn(),
}))

async function signIn() {
  await render(Page)
  await page.getByLabelText('Ton mail').fill('camille@example.org')
  await page.getByLabelText('Ton mot de passe').fill('un mot de passe solide')
  await page.getByRole('button', { name: 'Me connecter' }).click()
}

test('signs in, then asks for the secret code', async () => {
  authClientMock.signIn.email.mockImplementation(succeeds)
  await signIn()
  await vi.waitFor(() => expect(goto).toHaveBeenCalledWith('/compte/code-secret'))
})

test('says when the mail or the password is wrong', async () => {
  authClientMock.signIn.email.mockImplementation(() => fails(401))
  await signIn()
  await expect.element(page.getByRole('alert')).toHaveTextContent('Mail ou mot de passe incorrect.')
})

test('leads to the forgotten password and to a new account', async () => {
  await render(Page)
  await expect
    .element(page.getByRole('link', { name: 'Mot de passe oublié ?' }))
    .toHaveAttribute('href', '/compte/mot-de-passe-oublie')
  await expect
    .element(page.getByRole('link', { name: 'Pas encore de compte ? Crée-le' }))
    .toHaveAttribute('href', '/compte/creer')
})

test('signs in with Google, then asks for the secret code', async () => {
  vi.mocked(signInWithGoogle).mockResolvedValue('')
  await render(Page)
  await page.getByRole('button', { name: 'Continuer avec Google' }).click()
  expect(signInWithGoogle).toHaveBeenCalledWith('/compte/code-secret')
})

test('says when it cannot leave for Google', async () => {
  vi.mocked(signInWithGoogle).mockResolvedValue("Ça n'a pas marché. Vérifie ta connexion, puis réessaie.")
  await render(Page)
  await page.getByRole('button', { name: 'Continuer avec Google' }).click()
  await expect
    .element(page.getByRole('alert'))
    .toHaveTextContent("Ça n'a pas marché. Vérifie ta connexion, puis réessaie.")
})

test('explains the error Google came back with', async () => {
  state.page.url = new URL('http://localhost/compte/connexion?error=account_not_linked')
  await render(Page)
  await expect
    .element(page.getByRole('alert'))
    .toHaveTextContent(
      "Un compte existe déjà avec ce mail, mais son adresse n'a jamais été confirmée : connecte-toi avec ton mot de passe.",
    )
  state.page.url = new URL('http://localhost/compte/connexion')
})
