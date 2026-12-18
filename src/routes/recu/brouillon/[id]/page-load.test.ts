import { clear, createStore } from 'idb-keyval'
import { beforeEach, expect, test } from 'vitest'
import { saveDraft, type Draft } from '#lib/receipts/store.ts'
import { load } from './+page.ts'

const draft: Draft = {
  id: 'd1',
  fields: { amountCents: 100 },
  file: { name: 'recu.pdf', type: 'application/pdf', bytes: new ArrayBuffer(4) },
  createdAt: '2026-12-18T10:00:00Z',
}
const loadFor = (id: string) => load({ params: { id } } as Parameters<typeof load>[0])

beforeEach(() => clear(createStore('letatmedoit', 'local')))

test('loads the draft kept on the device', async () => {
  await saveDraft(draft)
  expect(await loadFor('d1')).toEqual({ draft })
})

test('answers "not found" for a draft that does not exist any more', async () => {
  await expect(loadFor('missing')).rejects.toMatchObject({
    status: 404,
    body: { message: "Ce brouillon n'existe pas, ou il est déjà devenu un reçu." },
  })
})
