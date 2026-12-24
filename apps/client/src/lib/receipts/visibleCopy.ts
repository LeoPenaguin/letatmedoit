import { toast } from 'svelte-sonner'
import { pickedDisk } from '#lib/platform/files.ts'
import { receiptStore, settingsStore } from '#lib/storage/index.ts'
import { copyReceipts } from './transfer.ts'

// After a save, when the option is on. A failed copy is told, and never undoes the save.
export async function copyIfOn(ids?: string[]) {
  try {
    const { copyFolder } = await settingsStore.get()
    if (copyFolder) await copyReceipts(receiptStore, pickedDisk(copyFolder), ids)
  } catch (error) {
    toast(`Le reçu est enregistré, mais sa copie dans ton dossier a échoué : ${String(error)}`)
  }
}
