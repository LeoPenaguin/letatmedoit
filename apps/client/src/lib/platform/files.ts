// The only place that touches the Mac's files: everything stays in the app's own data folder.
import { appDataDir, dirname, join } from '@tauri-apps/api/path'
import { exists, mkdir, readDir, readFile, rename, writeFile } from '@tauri-apps/plugin-fs'
import type { Disk } from '#lib/storage/disk.ts'

export const pathOf = async (path: string) => join(await appDataDir(), ...path.split('/'))

const ensureParent = async (path: string) => {
  await mkdir(await dirname(path), { recursive: true })
}

export const tauriDisk: Disk = {
  read: async (path) => {
    const full = await pathOf(path)
    return (await exists(full)) ? readFile(full) : undefined
  },
  write: async (path, bytes) => {
    const full = await pathOf(path)
    await ensureParent(full)
    await writeFile(full, bytes)
  },
  rename: async (from, to) => {
    const target = await pathOf(to)
    await ensureParent(target)
    await rename(await pathOf(from), target)
  },
  folders: async (path) => {
    const full = await pathOf(path)
    if (!(await exists(full))) return []
    return (await readDir(full))
      .filter((entry) => entry.isDirectory)
      .map((entry) => entry.name)
      .sort()
  },
}
