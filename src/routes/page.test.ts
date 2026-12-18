import { clear, createStore } from 'idb-keyval'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-svelte'
import { beforeEach, expect, test, vi } from 'vitest'
import { refreshAll } from '$app/navigation'
import { listDeclaredYears, type Receipt } from '#lib/receipts/store.ts'
import { setAccountKey } from '#lib/sync/accountKey.ts'
import { sync } from '#lib/sync/sync.ts'
import { downloadFile } from '#lib/download.ts'
import Page from './+page.svelte'

vi.mock('$app/navigation', () => ({ refreshAll: vi.fn() }))
vi.mock('#lib/sync/sync.ts', () => ({ sync: vi.fn() }))
vi.mock('#lib/download.ts', () => ({ downloadFile: vi.fn() }))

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

test('explains the app in three steps before the first receipt', async () => {
  await render(Page, { props: { data: { receipts: [], declaredYears: [], email: undefined }, params: {} } })
  await expect
    .element(page.getByRole('heading', { level: 1, name: "Tes dons te rapportent de l'argent." }))
    .toBeVisible()
  for (const step of ['Dépose ton reçu', 'On le lit pour toi', 'On te dit quoi déclarer']) {
    await expect.element(page.getByText(step)).toBeVisible()
  }
  await expect.element(page.getByRole('link', { name: 'Ajouter un reçu' })).toHaveAttribute('href', '/recu/nouveau')
})

test('shows the receipts year by year, one card each', async () => {
  await render(Page, { props: { data: { receipts: [receipt], declaredYears: [], email: undefined }, params: {} } })
  await expect.element(page.getByRole('heading', { level: 1, name: 'Tes dons' })).toBeVisible()
  await expect.element(page.getByRole('heading', { level: 2, name: 'Dons 2025' })).toBeVisible()
  await expect.element(page.getByRole('link', { name: 'Restos du cœur' })).toHaveAttribute('href', '/recu/a')
  await expect.element(page.getByText('7UQ', { exact: true })).toBeVisible()
})

test('remembers a year declared and refreshes the recap', async () => {
  await render(Page, { props: { data: { receipts: [receipt], declaredYears: [], email: undefined }, params: {} } })
  await page.getByRole('button', { name: "J'ai déclaré ces dons" }).click()
  await vi.waitFor(() => expect(refreshAll).toHaveBeenCalled())
  expect(await listDeclaredYears()).toEqual([2025])
})

const renderEmpty = (email?: string) =>
  render(Page, { props: { data: { receipts: [], declaredYears: [], email }, params: {} } })

test('offers to find the receipts on every device, without syncing', async () => {
  await renderEmpty()
  await expect
    .element(page.getByRole('link', { name: 'Retrouver mes reçus sur tous mes appareils' }))
    .toHaveAttribute('href', '/compte/connexion')
  await expect.element(page.getByRole('link', { name: 'Taper mon code secret' })).not.toBeInTheDocument()
  expect(sync).not.toHaveBeenCalled()
})

test('asks the signed-in person for the secret code once per launch', async () => {
  await renderEmpty('camille@example.org')
  await expect
    .element(page.getByRole('link', { name: 'Taper mon code secret' }))
    .toHaveAttribute('href', '/compte/code-secret')
  expect(sync).not.toHaveBeenCalled()
})

test('syncs once the secret code is entered, then refreshes the recap', async () => {
  const key = new Uint8Array(32)
  setAccountKey(key)
  await renderEmpty('camille@example.org')
  await expect
    .element(page.getByRole('region', { name: 'Ton compte' }).getByRole('status'))
    .toHaveTextContent('Tes reçus sont à jour sur tous tes appareils.')
  await expect.element(page.getByRole('link', { name: 'Taper mon code secret' })).not.toBeInTheDocument()
  expect(sync).toHaveBeenCalledWith(key)
  expect(refreshAll).toHaveBeenCalledOnce()
})

test('says when the sync failed, the receipts staying on the device', async () => {
  vi.mocked(sync).mockRejectedValue(new Error('offline'))
  setAccountKey(new Uint8Array(32))
  await renderEmpty()
  await expect
    .element(page.getByRole('region', { name: 'Ton compte' }).getByRole('status'))
    .toHaveTextContent("La synchro n'a pas marché : tes reçus restent sur cet appareil. Réessaie plus tard.")
  expect(refreshAll).not.toHaveBeenCalled()
})

test('downloads the yearly reminders for the calendar', async () => {
  await renderEmpty()
  await page.getByRole('button', { name: 'Ajouter les rappels à mon calendrier' }).click()
  const [[name, type, calendar]] = vi.mocked(downloadFile).mock.calls
  expect([name, type]).toEqual(['rappels-letatmedoit.ics', 'text/calendar'])
  expect(calendar).toContain(`URL:${location.origin}/`)
  await expect
    .element(page.getByRole('region', { name: 'Rappels' }).getByRole('status'))
    .toHaveTextContent('Ouvre le fichier téléchargé pour ajouter les rappels à ton calendrier.')
})

test('leads to the export once there are receipts', async () => {
  await renderEmpty()
  await expect.element(page.getByRole('link', { name: 'Exporter mes reçus' })).not.toBeInTheDocument()
  await render(Page, { props: { data: { receipts: [receipt], declaredYears: [], email: undefined }, params: {} } })
  await expect.element(page.getByRole('link', { name: 'Exporter mes reçus' })).toHaveAttribute('href', '/export')
})
