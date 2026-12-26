import type { Disk } from './disk.ts'

// <the app's data folder>/settings.json: what this device needs to find the rest. The appearance stays with
// mode-watcher, in the app's own storage.
export type Settings = { folder?: string } // where the person keeps their receipts, none until they choose

const PATH = 'settings.json'
const SCHEMA_VERSION = 1

export function createSettingsStore(disk: Disk) {
  // An unreadable file is never overwritten: the error stops the save, and the person is told.
  async function get(): Promise<Settings> {
    const bytes = await disk.read(PATH)
    if (!bytes) return {}
    const { schemaVersion, ...settings } = JSON.parse(new TextDecoder().decode(bytes)) as {
      schemaVersion?: unknown
    } & Settings
    if (schemaVersion !== SCHEMA_VERSION) throw new Error(`${PATH} n'est pas dans un format connu`)
    return settings
  }

  async function set(settings: Settings) {
    await get()
    const bytes = new TextEncoder().encode(JSON.stringify({ schemaVersion: SCHEMA_VERSION, ...settings }, null, 2))
    await disk.write(`${PATH}.tmp`, bytes)
    await disk.rename(`${PATH}.tmp`, PATH)
  }

  return { get, set }
}
