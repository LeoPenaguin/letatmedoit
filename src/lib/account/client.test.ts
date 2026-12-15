import { expect, test, vi } from 'vitest'
import { authClient, authErrorMessage, googleErrorMessage, signInWithGoogle } from './client.ts'

// The real client is a proxy that refuses spies: a plain double in its place.
vi.mock('better-auth/svelte', () => ({ createAuthClient: () => ({ signIn: { social: vi.fn() } }) }))

test('explains each refusal of the sign-in server in French', () => {
  expect(authErrorMessage(401)).toBe('Mail ou mot de passe incorrect.')
  expect(authErrorMessage(403)).toMatch(/^Confirme d'abord ton adresse/u)
  expect(authErrorMessage(422)).toBe('Un compte existe déjà avec ce mail : connecte-toi.')
  expect(authErrorMessage(500)).toBe("Ça n'a pas marché. Vérifie ta connexion, puis réessaie.")
})

test('leaves for Google, coming back to the given screen, or to the sign-in screen when it fails', async () => {
  const social = vi.mocked(authClient.signIn.social).mockResolvedValue({ data: null, error: null })
  expect(await signInWithGoogle('/compte/code-secret')).toBe('')
  expect(social).toHaveBeenCalledWith({
    provider: 'google',
    callbackURL: '/compte/code-secret',
    errorCallbackURL: '/compte/connexion',
  })
})

test('says when it cannot leave for Google', async () => {
  vi.mocked(authClient.signIn.social).mockResolvedValue({ data: null, error: { status: 500 } })
  expect(await signInWithGoogle('/')).toBe("Ça n'a pas marché. Vérifie ta connexion, puis réessaie.")
})

test('explains the error Google came back with', () => {
  expect(googleErrorMessage(null)).toBe('')
  expect(googleErrorMessage('account_not_linked')).toMatch(/^Un compte existe déjà avec ce mail, mais son adresse/u)
  expect(googleErrorMessage('access_denied')).toBe("La connexion avec Google n'a pas marché. Réessaie.")
})
