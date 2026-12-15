import type { Handle, ServerInit } from '@sveltejs/kit/hooks'
import { building } from '$app/env'
import { svelteKitHandler } from 'better-auth/svelte-kit'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { auth } from '#lib/server/auth.ts'
import { db } from '#lib/server/db/index.ts'

// The database follows the code: pending migrations run once, when the server starts (drizzle/ ships with the image).
// ponytail: one container at a time; with several, run them before starting instead.
export const init: ServerInit = async () => {
  await migrate(db, { migrationsFolder: 'drizzle' })
}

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
