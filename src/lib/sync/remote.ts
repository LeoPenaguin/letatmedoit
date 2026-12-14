// The sync routes of the server (src/routes/api/sync): encrypted items, ids and dates.
export type SyncedItem = { id: string; deleted: boolean; updatedAt: string }

const SYNC_URL = '/api/sync'

function checked(response: Response) {
  if (!response.ok) throw new Error(`Sync failed: ${String(response.status)}`)
  return response
}

export async function listRemoteItems(): Promise<SyncedItem[]> {
  return (await checked(await fetch(SYNC_URL)).json()) as SyncedItem[]
}

export async function downloadItem(id: string) {
  return new Uint8Array(await checked(await fetch(`${SYNC_URL}/${id}`)).arrayBuffer())
}

// Both return the date the server kept for the change.
export async function uploadItem(id: string, sealed: Uint8Array<ArrayBuffer>) {
  const response = checked(await fetch(`${SYNC_URL}/${id}`, { method: 'PUT', body: sealed }))
  return ((await response.json()) as { updatedAt: string }).updatedAt
}

export async function deleteRemoteItem(id: string) {
  checked(await fetch(`${SYNC_URL}/${id}`, { method: 'DELETE' }))
}
