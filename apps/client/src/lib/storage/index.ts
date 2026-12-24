import { isTauri } from '@tauri-apps/api/core'
import { tauriDisk } from '#lib/platform/files.ts'
import { memoryDisk } from './disk.ts'
import { createReceiptStore } from './receiptStore.ts'

// In a plain browser (vite dev), receipts live in memory: nothing is written anywhere.
export const receiptStore = createReceiptStore(isTauri() ? tauriDisk : memoryDisk())
