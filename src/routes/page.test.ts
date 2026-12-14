import { clear, createStore } from 'idb-keyval'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-svelte'
import { beforeEach, expect, test, vi } from 'vitest'
import { refreshAll } from '$app/navigation'
import { listDeclaredYears, type Receipt } from '#lib/receipts/store.ts'
import { authClient } from '#lib/account/client.ts'
import { getAccountKey, setAccountKey } from '#lib/sync/accountKey.ts'
import { sync } from '#lib/sync/sync.ts'
import Page from './+page.svelte'

vi.mock('$app/navigation', () => ({ refreshAll: vi.fn() }))
vi.mock('#lib/sync/sync.ts', () => ({ sync: vi.fn() }))
vi.mock('#lib/account/client.ts', () => ({ authClient: { signOut: vi.fn() } }))

const receipt: Receipt = {
  id: 'a',
  organization: 'Restos du cœur',
  kind: 'personsInNeed',
  amountCents: 10_000,
  date: '2025-11-02',
}

beforeEach(async () => {
  await clear(createStore('letatmedoit', 'local'))
  vi.useFakeTimers({ now: new Date(2026, 11, 13), toFake: ['Date'] })
  vi.mocked(refreshAll).mockClear()
  vi.mocked(sync).mockReset()
  setAccountKey(undefined)
  return () => vi.useRealTimers()
})

test('invites to add a first receipt', async () => {
  await render(Page, { props: { data: { receipts: [], declaredYears: [] }, params: {} } })
  await expect.element(page.getByRole('heading', { level: 1, name: "L'État me doit" })).toBeVisible()
  await expect.element(page.getByText(/^Dépose ton premier reçu de don/)).toBeVisible()
  await expect.element(page.getByRole('link', { name: 'Ajouter un reçu' })).toHaveAttribute('href', '/recu/nouveau')
})

test('shows a card per year of donation', async () => {
  await render(Page, { props: { data: { receipts: [receipt], declaredYears: [] }, params: {} } })
  await expect.element(page.getByRole('heading', { level: 2, name: 'Dons 2025' })).toBeVisible()
  await expect.element(page.getByText('Case 7UQ : 100,00 €')).toBeVisible()
})

test('remembers a year declared and refreshes the recap', async () => {
  await render(Page, { props: { data: { receipts: [receipt], declaredYears: [] }, params: {} } })
  await page.getByRole('button', { name: "J'ai déclaré ces dons" }).click()
  await vi.waitFor(() => expect(refreshAll).toHaveBeenCalled())
  expect(await listDeclaredYears()).toEqual([2025])
})

const renderEmpty = () => render(Page, { props: { data: { receipts: [], declaredYears: [] }, params: {} } })

test('offers to find the receipts on every device, without syncing', async () => {
  await renderEmpty()
  await expect
    .element(page.getByRole('link', { name: 'Retrouver mes reçus sur tous mes appareils' }))
    .toHaveAttribute('href', '/compte/code-secret')
  expect(sync).not.toHaveBeenCalled()
})

test('syncs once the secret code is entered, then refreshes the recap', async () => {
  const key = new Uint8Array(32)
  setAccountKey(key)
  await renderEmpty()
  await expect.element(page.getByRole('status')).toHaveTextContent('Tes reçus sont à jour sur tous tes appareils.')
  expect(sync).toHaveBeenCalledWith(key)
  expect(refreshAll).toHaveBeenCalledOnce()
})

test('says when the sync failed, the receipts staying on the device', async () => {
  vi.mocked(sync).mockRejectedValue(new Error('offline'))
  setAccountKey(new Uint8Array(32))
  await renderEmpty()
  await expect
    .element(page.getByRole('status'))
    .toHaveTextContent("La synchro n'a pas marché : tes reçus restent sur cet appareil. Réessaie plus tard.")
  expect(refreshAll).not.toHaveBeenCalled()
})

test('signs out and forgets the account key', async () => {
  setAccountKey(new Uint8Array(32))
  await renderEmpty()
  await expect
    .element(page.getByRole('link', { name: 'Supprimer mon compte' }))
    .toHaveAttribute('href', '/compte/supprimer')
  await page.getByRole('button', { name: 'Me déconnecter' }).click()
  await expect.element(page.getByRole('link', { name: 'Retrouver mes reçus sur tous mes appareils' })).toBeVisible()
  expect(authClient.signOut).toHaveBeenCalledOnce()
  expect(getAccountKey()).toBeUndefined()
})
