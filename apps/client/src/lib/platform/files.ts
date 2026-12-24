// The only place that touches the Mac's files: everything goes in the app's own data folder.
import { appDataDir, join } from '@tauri-apps/api/path'
import { exists, mkdir, readFile, rename, writeFile } from '@tauri-apps/plugin-fs'

async function pathOf(name: string) {
  const folder = await appDataDir()
  await mkdir(folder, { recursive: true })
  return join(folder, name)
}

// Written to a temporary file first, then renamed: a power cut leaves the old file or the new one, never half of it.
export async function writeAppFile(name: string, bytes: Uint8Array) {
  const path = await pathOf(name)
  await writeFile(`${path}.tmp`, bytes)
  await rename(`${path}.tmp`, path)
}

// Undefined when the file does not exist yet.
export async function readAppFile(name: string): Promise<Uint8Array | undefined> {
  const path = await pathOf(name)
  return (await exists(path)) ? readFile(path) : undefined
}
