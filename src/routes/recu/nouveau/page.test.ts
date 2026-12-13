import { clear, createStore } from 'idb-keyval'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-svelte'
import { beforeEach, expect, test, vi } from 'vitest'
import { goto } from '$app/navigation'
import { listReceipts, saveReceipt } from '#lib/receipts/store.ts'
import Page from './+page.svelte'

vi.mock('$app/navigation', () => ({ goto: vi.fn() }))
vi.mock(import('#lib/receipts/store.ts'), async (original) => {
  const store = await original()
  return { ...store, saveReceipt: vi.fn(store.saveReceipt) }
})

beforeEach(async () => {
  await clear(createStore('letatmedoit', 'local'))
  vi.mocked(goto).mockClear()
})

async function fill(amount: string, kind = 'Aide aux personnes en difficulté (75 %)') {
  await page.getByLabelText('Organisme').fill('  Restos du cœur ')
  await page.getByLabelText('Montant du don, en euros').fill(amount)
  await page.getByLabelText('Date du don').fill('2025-11-02')
  await page.getByRole('radio', { name: kind }).click()
}

test('keeps the receipt and its file, then goes back to the recap', async () => {
  await render(Page)
  const file = new File(['%PDF'], 'recu.pdf', { type: 'application/pdf' })
  await userEvent.upload(page.getByLabelText('Ton reçu : photo, PDF ou capture'), file)
  await fill('12,50')
  await page.getByRole('button', { name: 'Enregistrer' }).click()

  await vi.waitFor(() => expect(goto).toHaveBeenCalledWith('/'))
  const [receipt] = await listReceipts()
  expect(receipt).toMatchObject({
    organization: 'Restos du cœur',
    amountCents: 1250,
    date: '2025-11-02',
    kind: 'personsInNeed',
  })
  expect(receipt.file).toMatchObject({ name: 'recu.pdf', type: 'application/pdf' })
})

test('keeps a receipt typed by hand, without file', async () => {
  await render(Page)
  await page.getByRole('radio', { name: 'Aide aux personnes en difficulté (75 %)' }).click()
  await fill('50', 'Intérêt général (66 %)')
  await page.getByRole('button', { name: 'Enregistrer' }).click()
  await vi.waitFor(() => expect(goto).toHaveBeenCalled())
  const [receipt] = await listReceipts()
  expect(receipt).toMatchObject({ kind: 'generalInterest', amountCents: 5000 })
  expect(receipt.file).toBeUndefined()
})

test('explains an amount it cannot read, and keeps nothing', async () => {
  await render(Page)
  await fill('douze')
  await page.getByRole('button', { name: 'Enregistrer' }).click()
  await expect.element(page.getByText('Indique un montant en euros, par exemple 50 ou 12,50.')).toBeVisible()
  await expect.element(page.getByLabelText('Montant du don, en euros')).toHaveAttribute('aria-invalid', 'true')
  expect(goto).not.toHaveBeenCalled()
  expect(await listReceipts()).toEqual([])
})

test('says so when the device refuses to keep the receipt', async () => {
  vi.mocked(saveReceipt).mockRejectedValueOnce(new DOMException('', 'QuotaExceededError'))
  await render(Page)
  await fill('50')
  await page.getByRole('button', { name: 'Enregistrer' }).click()
  await expect.element(page.getByText(/^Ton reçu n'a pas pu être enregistré sur cet appareil/)).toBeVisible()
  expect(goto).not.toHaveBeenCalled()
})

test('offers a way back to the recap', async () => {
  await render(Page)
  await expect.element(page.getByRole('link', { name: 'Annuler' })).toHaveAttribute('href', '/')
})
