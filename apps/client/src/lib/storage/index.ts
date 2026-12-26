import { isTauri } from '@tauri-apps/api/core'
import { pickedDisk, tauriDisk } from '#lib/platform/files.ts'
import { memoryDisk } from './disk.ts'
import { createHome } from './home.ts'
import { createSettingsStore } from './settingsStore.ts'

// In a plain browser (vite dev), everything lives in memory: nothing is written anywhere.
const appDisk = isTauri() ? tauriDisk : memoryDisk()
const browserDisk = memoryDisk()

export const folderHome = createHome({
  settings: createSettingsStore(appDisk),
  old: appDisk,
  diskAt: (folder) => (isTauri() ? pickedDisk(folder) : browserDisk),
})
export const receiptStore = folderHome.receipts
export const declarationStore = folderHome.declarations
