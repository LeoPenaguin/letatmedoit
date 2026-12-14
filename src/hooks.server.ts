import type { Handle } from '@sveltejs/kit/hooks'
import { building } from '$app/env'
import { svelteKitHandler } from 'better-auth/svelte-kit'
import { auth } from '#lib/server/auth.ts'

// The Content-Security-Policy itself is set by SvelteKit (kit.csp in vite.config.ts), with per-request nonces.
const SECURITY_HEADERS = {
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
}

export const handle: Handle = async ({ event, resolve }) => {
  // Better Auth answers its own routes (/api/auth/…); every other request goes on.
  const response = await svelteKitHandler({ auth, event, resolve, building })
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) response.headers.set(name, value)
  return response
}
