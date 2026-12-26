// The only place that touches the files of the device: the app's own data folder, and the folders the person picks.
import { appDataDir, dirname, join } from '@tauri-apps/api/path'
import { open } from '@tauri-apps/plugin-dialog'
import { exists, mkdir, readDir, readFile, remove, rename, writeFile } from '@tauri-apps/plugin-fs'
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
    exists: async (path) => exists(await fullPath(path)),
    remove: async (path) => {
      const full = await fullPath(path)
      if (await exists(full)) await remove(full, { recursive: true })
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

export async function pickFolder(title: string) {
  const chosen = await open({ directory: true, recursive: true, title })
  return typeof chosen === 'string' ? chosen : undefined
}
