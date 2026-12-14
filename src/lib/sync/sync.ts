// Brings this device and the server to the same receipts. Everything is sealed with the account key before it leaves.
// ponytail: the most recent copy wins, by date (devices compare their clock with the server's); a merge field by field
// would only matter if the same receipt were edited on two devices between two syncs.
import { open, seal } from '#lib/crypto/sealed.ts'
import {
  clearPendingDeletion,
  forgetReceipt,
  listDeclaredYears,
  listPendingDeletions,
  listReceipts,
  markDeclared,
  saveReceipt,
} from '#lib/receipts/store.ts'
import { decodeReceipt, decodeYears, encodeReceipt, encodeYears } from './payload.ts'
import { deleteRemoteItem, downloadItem, listRemoteItems, uploadItem, type SyncedItem } from './remote.ts'

// The declared years travel as one item: a year once declared stays declared, so merging is a union.
const DECLARED_YEARS_ID = 'declared-years'

async function pushDeletions() {
  for (const id of await listPendingDeletions()) {
    await deleteRemoteItem(id)
    await clearPendingDeletion(id)
  }
}

async function pullReceipts(accountKey: Uint8Array, remote: SyncedItem[]) {
  const local = new Map((await listReceipts()).map((receipt) => [receipt.id, receipt]))
  for (const item of remote) {
    const mine = local.get(item.id)
    if (item.id === DECLARED_YEARS_ID || (mine?.updatedAt ?? '') >= item.updatedAt) continue
    if (item.deleted) await forgetReceipt(item.id)
    else
      await saveReceipt({
        ...decodeReceipt(await open(accountKey, await downloadItem(item.id))),
        updatedAt: item.updatedAt,
      })
  }
}

async function pushReceipts(accountKey: Uint8Array, remote: SyncedItem[]) {
  const kept = new Map(remote.filter((item) => !item.deleted).map((item) => [item.id, item.updatedAt]))
  for (const receipt of await listReceipts()) {
    if ((kept.get(receipt.id) ?? '') >= (receipt.updatedAt ?? ' ')) continue
    const updatedAt = await uploadItem(receipt.id, await seal(accountKey, encodeReceipt(receipt)))
    await saveReceipt({ ...receipt, updatedAt })
  }
}

async function syncDeclaredYears(accountKey: Uint8Array, item: SyncedItem | undefined) {
  const local = await listDeclaredYears()
  const remote = item ? decodeYears(await open(accountKey, await downloadItem(item.id))) : []
  const merged = [...new Set([...local, ...remote])].toSorted((first, second) => first - second)
  for (const year of merged) if (!local.includes(year)) await markDeclared(year)
  if (merged.length > remote.length) await uploadItem(DECLARED_YEARS_ID, await seal(accountKey, encodeYears(merged)))
}

export async function sync(accountKey: Uint8Array) {
  await pushDeletions()
  const remote = await listRemoteItems()
  await pullReceipts(accountKey, remote)
  await pushReceipts(accountKey, remote)
  await syncDeclaredYears(
    accountKey,
    remote.find((item) => item.id === DECLARED_YEARS_ID),
  )
}
