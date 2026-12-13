import type { RequestEvent } from '@sveltejs/kit'
import { expect, test } from 'vitest'
import { handle } from './hooks.server.ts'

test('adds the security headers to every response', async () => {
  const response = await handle({
    event: {} as RequestEvent,
    resolve: () => Promise.resolve(new Response('ok')),
  })
  expect(response.headers.get('Referrer-Policy')).toBe('no-referrer')
  expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff')
  expect(response.headers.get('Permissions-Policy')).toContain('camera=()')
})
