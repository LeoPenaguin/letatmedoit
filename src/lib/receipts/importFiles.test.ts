import { clear, createStore } from 'idb-keyval'
import { beforeEach, expect, test, vi } from 'vitest'
import generalInterestUrl from '../../test/receipts/cerfa-general-interest.pdf?url'
import { importFiles } from './importFiles.ts'
import { listDrafts } from './store.ts'

beforeEach(() => clear(createStore('letatmedoit', 'local')))

async function pdf(url: string, name: string) {
  const response = await fetch(url)
  return new File([await response.arrayBuffer()], name, { type: 'application/pdf' })
}

test('makes one draft per file, with what was read on it', async () => {
  const onprogress = vi.fn()
  const files = [
    await pdf(generalInterestUrl, 'amis.pdf'),
    new File(['not a pdf'], 'abime.pdf', { type: 'application/pdf' }),
  ]
  expect(await importFiles(files, onprogress)).toEqual({ created: 2, skipped: 0 })
  expect(onprogress.mock.calls).toEqual([[0], [1]])
  const drafts = await listDrafts()
  expect(drafts).toHaveLength(2)
  expect(drafts.find(({ file }) => file.name === 'amis.pdf')).toMatchObject({
    fields: { organization: 'Association Les Amis du Square', amountCents: 5000 },
    file: { type: 'application/pdf' },
  })
  // A file that cannot be read still makes a draft, to fill by hand.
  expect(drafts.find(({ file }) => file.name === 'abime.pdf')?.fields).toEqual({})
})

test('skips the files that are neither a PDF nor a picture', async () => {
  const files = [new File(['notes'], 'notes.txt', { type: 'text/plain' })]
  expect(await importFiles(files, vi.fn())).toEqual({ created: 0, skipped: 1 })
  expect(await listDrafts()).toEqual([])
})
