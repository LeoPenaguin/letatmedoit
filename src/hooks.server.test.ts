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
