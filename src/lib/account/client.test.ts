import { expect, test } from 'vitest'
import { authErrorMessage } from './client.ts'

test('explains each refusal of the sign-in server in French', () => {
  expect(authErrorMessage(401)).toBe('Mail ou mot de passe incorrect.')
  expect(authErrorMessage(403)).toMatch(/^Confirme d'abord ton adresse/u)
  expect(authErrorMessage(422)).toBe('Un compte existe déjà avec ce mail : connecte-toi.')
  expect(authErrorMessage(500)).toBe("Ça n'a pas marché. Vérifie ta connexion, puis réessaie.")
})
