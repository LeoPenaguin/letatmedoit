import { clear, createStore } from 'idb-keyval'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-svelte'
import { beforeEach, expect, test, vi } from 'vitest'
import { refreshAll } from '$app/navigation'
import { listDeclaredYears, type Draft, type Receipt } from '#lib/receipts/store.ts'
import { setAccountKey } from '#lib/sync/accountKey.ts'
import { sync } from '#lib/sync/sync.ts'
import { downloadFile } from '#lib/download.ts'
import { importFiles } from '#lib/receipts/importFiles.ts'
import Page from './+page.svelte'

vi.mock('$app/navigation', () => ({ refreshAll: vi.fn() }))
vi.mock('#lib/sync/sync.ts', () => ({ sync: vi.fn() }))
vi.mock('#lib/download.ts', () => ({ downloadFile: vi.fn() }))
vi.mock('#lib/receipts/importFiles.ts', () => ({ importFiles: vi.fn() }))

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
  vi.mocked(importFiles).mockReset()
  setAccountKey(undefined)
  return () => vi.useRealTimers()
})

test('explains the app in three steps before the first receipt', async () => {
  await render(Page, { props: { data: { receipts: [], drafts: [], declaredYears: [], email: undefined }, params: {} } })
  await expect
    .element(page.getByRole('heading', { level: 1, name: "Tes dons te rapportent de l'argent." }))
    .toBeVisible()
  for (const step of ['Dépose ton reçu', 'On le lit pour toi', 'On te dit quoi déclarer']) {
    await expect.element(page.getByText(step)).toBeVisible()
  }
  await expect
    .element(page.getByRole('link', { name: 'Remplir un reçu à la main' }))
    .toHaveAttribute('href', '/recu/nouveau')
})

test('shows the receipts year by year, one card each', async () => {
  await render(Page, {
    props: { data: { receipts: [receipt], drafts: [], declaredYears: [], email: undefined }, params: {} },
  })
  await expect.element(page.getByRole('heading', { level: 1, name: 'Tu as donné 100,00 €.' })).toBeVisible()
  await expect.element(page.getByRole('heading', { level: 2, name: 'Dons 2025' })).toBeVisible()
  await expect.element(page.getByRole('link', { name: 'Restos du cœur' })).toHaveAttribute('href', '/recu/a')
  await expect
    .element(page.getByRole('region', { name: 'Dons 2025' }).getByText('Case 7UQ', { exact: true }))
    .toBeVisible()
})

test('undoes a year declared by mistake', async () => {
  await render(Page, {
    props: { data: { receipts: [receipt], drafts: [], declaredYears: [2025], email: undefined }, params: {} },
  })
  await page.getByRole('button', { name: 'Finalement, pas encore déclaré' }).click()
  await vi.waitFor(() => expect(refreshAll).toHaveBeenCalled())
  expect(await listDeclaredYears()).toEqual([])
})

test('remembers a year declared and refreshes the recap', async () => {
  await render(Page, {
    props: { data: { receipts: [receipt], drafts: [], declaredYears: [], email: undefined }, params: {} },
  })
  await page.getByRole('button', { name: "J'ai déclaré ces dons" }).click()
  await vi.waitFor(() => expect(refreshAll).toHaveBeenCalled())
  expect(await listDeclaredYears()).toEqual([2025])
})

const renderEmpty = (email?: string) =>
  render(Page, { props: { data: { receipts: [], drafts: [], declaredYears: [], email }, params: {} } })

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
  await render(Page, {
    props: { data: { receipts: [receipt], drafts: [], declaredYears: [], email: undefined }, params: {} },
  })
  await expect.element(page.getByRole('link', { name: 'Exporter mes reçus' })).toHaveAttribute('href', '/export')
})

const pdfs = (count: number) =>
  Array.from({ length: count }, (_, index) => new File(['%PDF'], `${String(index)}.pdf`, { type: 'application/pdf' }))
const dropZoneStatus = () => page.getByRole('status').first()
const chooseFiles = (files: File[]) => userEvent.upload(page.getByLabelText('Ajoute tes reçus'), files)

test('turns the files chosen at once into drafts, saying how far it got', async () => {
  let finish: () => void = () => undefined
  vi.mocked(importFiles).mockImplementation(async (files, onprogress) => {
    onprogress(1)
    await new Promise<void>((resolve) => (finish = resolve))
    return { created: files.length, skipped: 1 }
  })
  await renderEmpty()
  await chooseFiles(pdfs(3))
  await expect.element(dropZoneStatus()).toHaveTextContent('Je lis tes reçus : 2 sur 3…')
  await expect.element(page.getByLabelText('Ajoute tes reçus')).toBeDisabled()
  finish()
  await expect
    .element(dropZoneStatus())
    .toHaveTextContent('3 brouillons créés : vérifie-les avant de les enregistrer. 1 fichier ignoré : ni PDF ni image.')
  expect(refreshAll).toHaveBeenCalled()
})

test('counts a single draft, and says when no file could be used', async () => {
  vi.mocked(importFiles).mockResolvedValueOnce({ created: 1, skipped: 0 })
  await renderEmpty()
  await chooseFiles(pdfs(1))
  await expect.element(dropZoneStatus()).toHaveTextContent('1 brouillon créé : vérifie-les avant de les enregistrer.')
  vi.mocked(importFiles).mockResolvedValueOnce({ created: 0, skipped: 2 })
  await chooseFiles(pdfs(2))
  await expect
    .element(dropZoneStatus())
    .toHaveTextContent('Je ne sais lire que les PDF et les images : aucun brouillon créé.')
})

test('says when the drafts could not be kept on the device', async () => {
  vi.mocked(importFiles).mockRejectedValue(new Error('QuotaExceededError'))
  await renderEmpty()
  await chooseFiles(pdfs(2))
  await expect
    .element(dropZoneStatus())
    .toHaveTextContent(
      "Je n'ai pas pu garder tous tes brouillons sur cet appareil. Vérifie qu'il reste de la place, ou essaie hors navigation privée.",
    )
})

const draft = (id: string, fields: Draft['fields'], name: string): Draft => ({
  id,
  fields,
  file: { name, type: 'application/pdf', bytes: new ArrayBuffer(4) },
  createdAt: '2026-12-18T10:00:00Z',
})

test('lists the drafts to check, with what was read and what is left to fill', async () => {
  const drafts = [
    draft('d1', { organization: 'Secours populaire', amountCents: 4000, date: '2026-03-02' }, 'secours.pdf'),
    draft('d2', {}, 'scan.pdf'),
  ]
  await render(Page, { props: { data: { receipts: [], drafts, declaredYears: [], email: undefined }, params: {} } })
  await expect.element(page.getByRole('heading', { level: 2, name: 'À vérifier (2)' })).toBeVisible()
  await expect
    .element(page.getByRole('link', { name: 'Secours populaire' }))
    .toHaveAttribute('href', '/recu/brouillon/d1')
  await expect.element(page.getByText('secours.pdf · don du 2 mars 2026')).toBeVisible()
  await expect.element(page.getByText('40,00 €')).toBeVisible()
  await expect
    .element(page.getByRole('link', { name: 'Organisme à compléter' }))
    .toHaveAttribute('href', '/recu/brouillon/d2')
  await expect.element(page.getByText('scan.pdf · date à compléter')).toBeVisible()
  await expect.element(page.getByText('? €')).toBeVisible()
})

test('titles the receipts plainly when no year has anything left to get', async () => {
  await render(Page, {
    props: {
      data: { receipts: [{ ...receipt, date: '2019-11-02' }], drafts: [], declaredYears: [], email: undefined },
      params: {},
    },
  })
  await expect.element(page.getByRole('heading', { level: 1, name: 'Tes dons' })).toBeVisible()
})
