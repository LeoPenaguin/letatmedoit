import { isTauri } from '@tauri-apps/api/core'
import { tauriDisk } from '#lib/platform/files.ts'
import { memoryDisk } from './disk.ts'
import { createDeclarationStore } from './declarationStore.ts'
import { createReceiptStore } from './receiptStore.ts'
import { createSettingsStore } from './settingsStore.ts'

// In a plain browser (vite dev), everything lives in memory: nothing is written anywhere.
const disk = isTauri() ? tauriDisk : memoryDisk()
export const receiptStore = createReceiptStore(disk)
export const declarationStore = createDeclarationStore(disk)
export const settingsStore = createSettingsStore(disk)
