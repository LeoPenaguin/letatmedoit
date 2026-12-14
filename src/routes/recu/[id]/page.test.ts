import { clear, createStore } from 'idb-keyval'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-svelte'
import { beforeEach, expect, test, vi } from 'vitest'
import { goto } from '$app/navigation'
import { listReceipts, saveReceipt, type Receipt } from '#lib/receipts/store.ts'
import Page from './+page.svelte'

vi.mock('$app/navigation', () => ({ goto: vi.fn() }))

const receipt: Receipt = {
  id: 'r1',
  organization: 'Croix-Rouge',
  kind: 'generalInterest',
  amountCents: 3000,
  date: '2025-03-01',
}

beforeEach(async () => {
  await clear(createStore('letatmedoit', 'local'))
  await saveReceipt(receipt)
  vi.mocked(goto).mockClear()
  return () => vi.restoreAllMocks()
})

const renderPage = () => render(Page, { props: { data: { receipt }, params: { id: receipt.id } } })

test('corrects the receipt in place, then goes back to the recap', async () => {
  await renderPage()
  await expect.element(page.getByRole('heading', { level: 1, name: 'Modifie ton reçu' })).toBeVisible()
  await page.getByLabelText('Montant du don, en euros').fill('35')
  await page.getByRole('button', { name: 'Enregistrer' }).click()
  await vi.waitFor(() => expect(goto).toHaveBeenCalledWith('/'))
  expect(await listReceipts()).toEqual([{ ...receipt, amountCents: 3500, updatedAt: expect.any(String) as string }])
})

test('deletes the receipt once confirmed', async () => {
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)
  await renderPage()
  await page.getByRole('button', { name: 'Supprimer ce reçu' }).click()
  await vi.waitFor(() => expect(goto).toHaveBeenCalledWith('/'))
  expect(confirm).toHaveBeenCalledWith('Supprimer ce reçu ? Il disparaîtra de cet appareil.')
  expect(await listReceipts()).toEqual([])
})

test('keeps the receipt when the deletion is cancelled', async () => {
  vi.spyOn(window, 'confirm').mockReturnValue(false)
  await renderPage()
  await page.getByRole('button', { name: 'Supprimer ce reçu' }).click()
  expect(await listReceipts()).toEqual([receipt])
  expect(goto).not.toHaveBeenCalled()
})
