import { expect, test } from '@playwright/test'

test('links the web app manifest', async ({ page, request }) => {
  await page.goto('/')
  const href = await page.locator('link[rel="manifest"]').getAttribute('href')
  const manifest = (await (await request.get(href!)).json()) as { name: string; display: string }
  expect(manifest).toMatchObject({ name: "L'État me doit", display: 'standalone' })
})

test('registers the service worker', async ({ page }) => {
  await page.goto('/')
  const scope = await page.evaluate(async () => (await navigator.serviceWorker.ready).scope)
  expect(scope).toBe(new URL('/', page.url()).href)
})
