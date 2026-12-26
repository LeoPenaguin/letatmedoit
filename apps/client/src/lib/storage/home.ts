import { copyAll, removeMoved, type Stores } from './copyAll.ts'
import { createDeclarationStore } from './declarationStore.ts'
import type { Disk } from './disk.ts'
import { createReceiptStore } from './receiptStore.ts'
import type { createSettingsStore } from './settingsStore.ts'

// The person's files are in the folder they chose, by year. What the app keeps of them is beside, in a hidden folder:
// opening the same folder from another device gives everything back.
const APP_FOLDER = '.letatmedoit/'
const MARKER = `${APP_FOLDER}format.json`

// none: nothing yet, nothing chosen. old: receipts from before the choice, in the app's data folder. missing: the
// chosen folder is not where it was.
export type HomeStatus = 'none' | 'old' | 'missing' | 'ready'

const storesOf = (disk: Disk, prefix: string): Stores => ({
  receipts: createReceiptStore(disk, prefix),
  declarations: createDeclarationStore(disk, prefix),
})

// Before any choice: nothing to read, and a write is refused rather than lost.
const refuse = async () => Promise.reject(new Error("tu n'as pas encore choisi de dossier"))
const NOWHERE: Disk = {
  read: async () => Promise.resolve(undefined),
  exists: async () => Promise.resolve(false),
  folders: async () => Promise.resolve([]),
  write: refuse,
  rename: refuse,
  remove: refuse,
}

// An unplugged disk or a folder no longer allowed counts as missing.
const isHome = async (disk: Disk) => disk.exists(MARKER).catch(() => false)

// The same folder can have two spellings: a link, or other capitals on a Mac. Emptying « the old one » would then empty
// the only one.
async function isSamePlace(first: Disk, second: Disk) {
  const probe = `${APP_FOLDER}probe-${crypto.randomUUID()}`
  await first.write(probe, new Uint8Array([1]))
  try {
    return await second.exists(probe)
  } finally {
    await first.remove(probe)
  }
}

// A folder that went away is never made again, empty: the receipts would seem lost.
function guarded(disk: Disk): Disk {
  const check = async () => {
    if (!(await isHome(disk))) throw new Error('le dossier de tes reçus est introuvable')
    return disk
  }
  return {
    read: async (path) => (await check()).read(path),
    exists: async (path) => (await check()).exists(path),
    folders: async (path) => (await check()).folders(path),
    write: async (path, bytes) => (await check()).write(path, bytes),
    rename: async (from, to) => (await check()).rename(from, to),
    remove: async (path) => (await check()).remove(path),
  }
}

type Places = {
  settings: ReturnType<typeof createSettingsStore>
  old: Disk // the app's data folder, where receipts were kept before the choice
  diskAt: (folder: string) => Disk
}

export function createHome({ settings, old, diskAt }: Places) {
  let current = NOWHERE
  const disk: Disk = {
    read: async (path) => current.read(path),
    exists: async (path) => current.exists(path),
    folders: async (path) => current.folders(path),
    write: async (path, bytes) => current.write(path, bytes),
    rename: async (from, to) => current.rename(from, to),
    remove: async (path) => current.remove(path),
  }

  const hasOld = async () => {
    for (const shelf of ['receipts', 'drafts', 'trash']) if ((await old.folders(shelf)).length > 0) return true
    return old.exists('declarations.json')
  }

  async function open(): Promise<{ status: HomeStatus; folder: string }> {
    const { folder } = await settings.get()
    if (!folder) return { status: (await hasOld()) ? 'old' : 'none', folder: '' }
    current = guarded(diskAt(folder))
    return { status: (await isHome(diskAt(folder))) ? 'ready' : 'missing', folder }
  }

  // Uses a folder from now on, and brings there everything kept until then. A folder already used by the app, on this
  // device or another, is joined. Returns false when a missing folder was looked for and this is not it.
  async function choose(folder: string, { startAgain = false } = {}): Promise<false | { left: number }> {
    const before = await open()
    if (before.status === 'ready' && before.folder === folder) return { left: 0 }
    const target = diskAt(folder)
    if (!(await isHome(target))) {
      if (before.status === 'missing' && !startAgain) return false
      await target.write(MARKER, new TextEncoder().encode(JSON.stringify({ schemaVersion: 1 })))
    }
    let source: Stores | undefined
    if (before.status === 'old') source = storesOf(old, '')
    if (before.status === 'ready' && !(await isSamePlace(target, diskAt(before.folder)))) {
      source = storesOf(diskAt(before.folder), APP_FOLDER)
    }
    const copied = source && (await copyAll(source, storesOf(target, APP_FOLDER)))
    await settings.set({ folder })
    current = guarded(target)
    if (!source || !copied) return { left: 0 }
    const left = await removeMoved(source, copied)
    if (left === 0 && before.folder)
      await diskAt(before.folder)
        .remove(MARKER)
        .catch(() => undefined)
    return { left }
  }

  return { ...storesOf(disk, APP_FOLDER), open, choose }
}
