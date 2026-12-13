// Page load of the secret code screens: sends anyone not signed in to the sign-in screen.
import { redirect } from '@sveltejs/kit'
import { resolve } from '$app/paths'
import { authClient } from './client.ts'
import { fetchWrappedKeys } from './keys.ts'

export async function loadWrappedKeys({ fetch }: { fetch: typeof globalThis.fetch }) {
  const { data } = await authClient.getSession()
  if (!data) redirect(307, resolve('/compte/connexion'))
  return { wrapped: await fetchWrappedKeys(fetch) }
}
