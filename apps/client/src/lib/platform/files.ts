// The only place that touches the Mac's files: everything stays in the app's own data folder.
import { appDataDir, dirname, join } from '@tauri-apps/api/path'
import { exists, mkdir, readDir, readFile, rename, writeFile } from '@tauri-apps/plugin-fs'
import type { Disk } from '#lib/storage/disk.ts'

export const pathOf = async (path: string) => join(await appDataDir(), ...path.split('/'))

const ensureParent = async (path: string) => {
  await mkdir(await dirname(path), { recursive: true })
}

// A disk rooted at a folder: the app's data folder, or one the person picked for an export.
function folderDisk(fullPath: (path: string) => Promise<string>): Disk {
  return {
    read: async (path) => {
      const full = await fullPath(path)
      return (await exists(full)) ? readFile(full) : undefined
    },
    write: async (path, bytes) => {
      const full = await fullPath(path)
      await ensureParent(full)
      await writeFile(full, bytes)
    },
    rename: async (from, to) => {
      const target = await fullPath(to)
      await ensureParent(target)
      await rename(await fullPath(from), target)
    },
    folders: async (path) => {
      const full = await fullPath(path)
      if (!(await exists(full))) return []
      return (await readDir(full))
        .filter((entry) => entry.isDirectory)
        .map((entry) => entry.name)
        .sort()
    },
  }
}

export const tauriDisk = folderDisk(pathOf)

// Only a folder the person picked in the dialog: the dialog grants the app access to it, and to nothing else.
export const pickedDisk = (root: string) => folderDisk(async (path) => join(root, ...path.split('/')))
