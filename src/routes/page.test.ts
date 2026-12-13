import { clear, createStore } from 'idb-keyval'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-svelte'
import { beforeEach, expect, test, vi } from 'vitest'
import { refreshAll } from '$app/navigation'
import { listDeclaredYears, type Receipt } from '#lib/receipts/store.ts'
import Page from './+page.svelte'

vi.mock('$app/navigation', () => ({ refreshAll: vi.fn() }))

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
