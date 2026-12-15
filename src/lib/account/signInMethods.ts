// How the signed-in person signs in: an account made with Google has no password to ask for.
import { authClient } from './client.ts'

export async function loadSignInMethods() {
  const { data } = await authClient.listAccounts()
  return { hasPassword: data?.some(({ providerId }) => providerId === 'credential') ?? true }
}
