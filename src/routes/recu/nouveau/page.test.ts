import { clear, createStore } from 'idb-keyval'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-svelte'
import { beforeEach, expect, test, vi } from 'vitest'
import { goto } from '$app/navigation'
import { listReceipts, saveReceipt, type Receipt } from '#lib/receipts/store.ts'
import Page from './+page.svelte'

vi.mock('$app/navigation', () => ({ goto: vi.fn() }))

beforeEach(async () => {
  await clear(createStore('letatmedoit', 'local'))
  vi.mocked(goto).mockClear()
  return () => vi.restoreAllMocks()
})

const kept: Receipt = {
  id: 'a',
  organization: 'Secours populaire',
  kind: 'generalInterest',
  amountCents: 2000,
  date: '2026-01-05',
}

async function addSameReceipt() {
  await saveReceipt(kept)
  await render(Page)
  await page.getByLabelText('Organisme').fill('Secours populaire')
  await page.getByLabelText('Montant du don, en euros').fill('20')
  await page.getByLabelText('Date du don').fill('2026-01-05')
  await page.getByRole('button', { name: 'Enregistrer' }).click()
}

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

test('asks before adding a receipt already kept, and adds it if confirmed', async () => {
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)
  await addSameReceipt()
  await vi.waitFor(() => expect(goto).toHaveBeenCalledWith('/'))
  // Intl puts a non-breaking space before the euro sign.
  expect(confirm).toHaveBeenCalledWith(
    expect.stringMatching(
      /^Tu as déjà enregistré ce reçu : Secours populaire, 20,00\s€, 5 janvier 2026\. L'ajouter quand même \?$/u,
    ),
  )
  expect(await listReceipts()).toHaveLength(2)
})

test('keeps only the first receipt when the duplicate is not confirmed', async () => {
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
  await addSameReceipt()
  await vi.waitFor(() => expect(confirm).toHaveBeenCalledOnce())
  expect(await listReceipts()).toEqual([kept])
  expect(goto).not.toHaveBeenCalled()
})
