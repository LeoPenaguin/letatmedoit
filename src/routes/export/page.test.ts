import { unzipSync } from 'fflate'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-svelte'
import { beforeEach, expect, test, vi } from 'vitest'
import { downloadFile } from '#lib/download.ts'
import type { Receipt } from '#lib/receipts/store.ts'
import Page from './+page.svelte'

vi.mock('#lib/download.ts', () => ({ downloadFile: vi.fn() }))

const receipts: Receipt[] = [
  { id: 'a', organization: 'Restos du cœur', kind: 'personsInNeed', amountCents: 10_000, date: '2025-11-02' },
  { id: 'b', organization: 'WWF', kind: 'generalInterest', amountCents: 5000, date: '2023-02-01' },
]

beforeEach(() => {
  vi.useFakeTimers({ now: new Date(2026, 11, 14), toFake: ['Date'] })
  return () => vi.useRealTimers()
})

const renderWith = (list: Receipt[]) =>
  render(Page, { props: { data: { receipts: list, declaredYears: [] }, params: {} } })

test('shows the recap of every year, ready to print', async () => {
  await renderWith(receipts)
  await expect
    .element(page.getByRole('heading', { level: 2, name: 'Récap de tes dons au 14 décembre 2026' }))
    .toBeVisible()
  await expect.element(page.getByRole('heading', { level: 3, name: 'Dons 2025' })).toBeVisible()
  await expect.element(page.getByRole('heading', { level: 3, name: 'Dons 2023' })).toBeVisible()
  await expect.element(page.getByText('Case 7UQ : 100,00 €')).toBeVisible()
  await expect.element(page.getByRole('cell', { name: 'Restos du cœur' })).toBeVisible()
  await expect.element(page.getByRole('cell', { name: '1 février 2023' })).toBeVisible()
})

test('lists the receipts of a year past every deadline, without estimate', async () => {
  await renderWith([{ ...receipts[1], date: '2019-05-01' }])
  await expect.element(page.getByRole('heading', { level: 3, name: 'Dons 2019' })).toBeVisible()
  await expect.element(page.getByText(/^Réduction estimée/u)).not.toBeInTheDocument()
  await expect.element(page.getByRole('cell', { name: 'WWF' })).toBeVisible()
})

test('downloads every receipt in a .zip', async () => {
  await renderWith(receipts)
  await page.getByRole('button', { name: 'Télécharger mes reçus (.zip)' }).click()
  const [[name, type, archive]] = vi.mocked(downloadFile).mock.calls
  expect([name, type]).toEqual(['recus-letatmedoit.zip', 'application/zip'])
  expect(Object.keys(unzipSync(archive as Uint8Array))).toEqual(['recus.csv'])
})

test('opens the print dialog, where the recap can be saved as a PDF', async () => {
  const print = vi.spyOn(window, 'print').mockImplementation(() => undefined)
  await renderWith(receipts)
  await page.getByRole('button', { name: "Imprimer le récap ou l'enregistrer en PDF" }).click()
  expect(print).toHaveBeenCalledOnce()
  print.mockRestore()
})

test('says when there is nothing to export yet', async () => {
  await renderWith([])
  await expect.element(page.getByText("Tu n'as encore aucun reçu à exporter.")).toBeVisible()
  await expect.element(page.getByRole('button', { name: 'Télécharger mes reçus (.zip)' })).not.toBeInTheDocument()
})
