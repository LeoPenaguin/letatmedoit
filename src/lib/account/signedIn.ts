// Page loads of the account screens: they send anyone not signed in to the sign-in screen.
import { redirect } from '@sveltejs/kit'
import { resolve } from '$app/paths'
import { authClient } from './client.ts'
import { fetchWrappedKeys } from './keys.ts'

// The mail of the signed-in person, or undefined when nobody is (or the server cannot be reached).
export async function signedInEmail() {
  const { data } = await authClient.getSession()
  return data?.user.email
}

async function requireSignedIn() {
  const email = await signedInEmail()
  if (!email) redirect(307, resolve('/compte/connexion'))
  return email
}

export async function loadWrappedKeys({ fetch }: { fetch: typeof globalThis.fetch }) {
  await requireSignedIn()
  return { wrapped: await fetchWrappedKeys(fetch) }
}

// Who is signed in, and whether with a password: an account made with Google has none to ask for.
export async function loadAccount() {
  const email = await requireSignedIn()
  const { data } = await authClient.listAccounts()
  return { email, hasPassword: data?.some(({ providerId }) => providerId === 'credential') ?? true }
}
