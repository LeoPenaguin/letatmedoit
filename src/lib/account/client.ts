// Sign-in from the browser, through the routes Better Auth serves under /api/auth.
import { createAuthClient } from 'better-auth/svelte'

export const authClient = createAuthClient()

// The French message for a failed request of Better Auth, from its status.
export function authErrorMessage(status: number) {
  if (status === 401) return 'Mail ou mot de passe incorrect.'
  if (status === 403) return "Confirme d'abord ton adresse : clique sur le lien du mail qu'on t'a envoyé."
  if (status === 422) return 'Un compte existe déjà avec ce mail : connecte-toi.'
  return "Ça n'a pas marché. Vérifie ta connexion, puis réessaie."
}

// Leaves for Google, which sends back to callbackURL once signed in. Returns the message to show when it cannot leave.
export async function signInWithGoogle(callbackURL: string) {
  const result = await authClient.signIn.social({
    provider: 'google',
    callbackURL,
    errorCallbackURL: '/compte/connexion',
  })
  return result.error ? authErrorMessage(result.error.status) : ''
}

// The message for the error Better Auth sends back to the sign-in screen after Google.
export function googleErrorMessage(error: string | null) {
  if (!error) return ''
  if (error === 'account_not_linked') {
    return "Un compte existe déjà avec ce mail, mais son adresse n'a jamais été confirmée : connecte-toi avec ton mot de passe."
  }
  return "La connexion avec Google n'a pas marché. Réessaie."
}
