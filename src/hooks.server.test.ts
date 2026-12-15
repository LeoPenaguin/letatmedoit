import type { RequestEvent } from '@sveltejs/kit'
import { expect, test, vi } from 'vitest'
import { handle } from './hooks.server.ts'

const eventFor = (path: string) => {
  const url = new URL(path, 'http://localhost:5193')
  return { url, request: new Request(url) } as RequestEvent
}

test('adds the security headers to every response', async () => {
  const response = await handle({ event: eventFor('/'), resolve: () => Promise.resolve(new Response('ok')) })
  expect(response.headers.get('Referrer-Policy')).toBe('no-referrer')
  expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff')
  expect(response.headers.get('Permissions-Policy')).toContain('camera=()')
})

test('lets Better Auth answer its own routes', async () => {
  const resolve = vi.fn()
  const response = await handle({ event: eventFor('/api/auth/ok'), resolve })
  expect(await response.json()).toEqual({ ok: true })
  expect(resolve).not.toHaveBeenCalled()
  expect(response.headers.get('Referrer-Policy')).toBe('no-referrer')
})

test('brings the database to the latest migration at start, again without harm', async () => {
  const { init } = await import('./hooks.server.ts')
  const { db } = await import('#lib/server/db/index.ts')
  const { sql } = await import('drizzle-orm')
  const journal = (await import('../drizzle/meta/_journal.json')).default
  await init()
  await init()
  const applied = await db.execute(sql`select count(*)::int as count from drizzle.__drizzle_migrations`)
  expect(applied[0]).toEqual({ count: journal.entries.length })
})
