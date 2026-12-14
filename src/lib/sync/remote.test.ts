import { afterEach, expect, test, vi } from 'vitest'
import { deleteRemoteItem, downloadItem, listRemoteItems, uploadItem } from './remote.ts'

const answer = (response: Response) => vi.spyOn(window, 'fetch').mockResolvedValue(response)

afterEach(() => {
  vi.restoreAllMocks()
})

test('lists, downloads, uploads and deletes items through the sync routes', async () => {
  const fetch = answer(Response.json([{ id: 'a', deleted: false, updatedAt: '2026-12-14T10:00:00.000Z' }]))
  expect(await listRemoteItems()).toEqual([{ id: 'a', deleted: false, updatedAt: '2026-12-14T10:00:00.000Z' }])
  expect(fetch).toHaveBeenCalledWith('/api/sync')

  answer(new Response(new Uint8Array([1, 2])))
  expect(await downloadItem('a')).toEqual(new Uint8Array([1, 2]))

  const upload = answer(Response.json({ updatedAt: '2026-12-14T11:00:00.000Z' }))
  const sealed = new Uint8Array([3])
  expect(await uploadItem('a', sealed)).toBe('2026-12-14T11:00:00.000Z')
  expect(upload).toHaveBeenCalledWith('/api/sync/a', { method: 'PUT', body: sealed })

  const remove = answer(Response.json({ updatedAt: '2026-12-14T12:00:00.000Z' }))
  await deleteRemoteItem('a')
  expect(remove).toHaveBeenCalledWith('/api/sync/a', { method: 'DELETE' })
})

test('fails when the server refuses', async () => {
  answer(new Response(null, { status: 401 }))
  await expect(listRemoteItems()).rejects.toThrow('Sync failed: 401')
})
