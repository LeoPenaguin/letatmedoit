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
