import { clear, createStore } from 'idb-keyval'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-svelte'
import { beforeEach, expect, test, vi } from 'vitest'
import { goto } from '$app/navigation'
import { listReceipts } from '#lib/receipts/store.ts'
import Page from './+page.svelte'

vi.mock('$app/navigation', () => ({ goto: vi.fn() }))

beforeEach(() => clear(createStore('letatmedoit', 'local')))

test('keeps the new receipt on the device, then goes back to the recap', async () => {
  await render(Page)
  await expect.element(page.getByRole('heading', { level: 1, name: 'Ajoute un reçu' })).toBeVisible()
  await page.getByLabelText('Organisme').fill('Secours populaire')
  await page.getByLabelText('Montant du don, en euros').fill('20')
  await page.getByLabelText('Date du don').fill('2026-01-05')
  await page.getByRole('button', { name: 'Enregistrer' }).click()
  await vi.waitFor(() => expect(goto).toHaveBeenCalledWith('/'))
  expect(await listReceipts()).toMatchObject([{ organization: 'Secours populaire', amountCents: 2000 }])
})
