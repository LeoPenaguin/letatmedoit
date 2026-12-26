import { isTauri } from '@tauri-apps/api/core'
import { toast } from 'svelte-sonner'
import { pickFolder } from '#lib/platform/files.ts'
import type { HomeStatus } from './home.ts'
import { folderHome } from './index.ts'

// Where the receipts are, as the screens show it.
export const home: { status: 'loading' | HomeStatus; folder: string; failure: string; moving: boolean } = $state({
  status: 'loading',
  folder: '',
  failure: '',
  moving: false,
})

let choosing = false

export async function openHome() {
  try {
    // A plain browser has no folder to pick: everything stays in memory.
    if (!isTauri()) await folderHome.choose('memory')
    Object.assign(home, { failure: '', ...(await folderHome.open()) })
  } catch (error) {
    Object.assign(home, { status: 'missing', failure: `Tes réglages n'ont pas pu être lus : ${String(error)}` })
  }
}

// The folder can go away while the app is open: thrown away in the Finder, or on a disk that is unplugged.
export async function checkHome() {
  if (choosing || home.status === 'loading') return
  const opened = await folderHome.open().catch(() => undefined)
  if (opened) Object.assign(home, opened)
}

// Asks for a folder, then brings there what was kept until now. False when nothing changed.
export async function chooseHome() {
  home.failure = ''
  choosing = true
  try {
    const folder = await pickFolder('Où veux-tu ranger tes reçus ?')
    if (!folder) return false
    home.moving = true
    const result = await folderHome.choose(folder)
    Object.assign(home, await folderHome.open())
    toast(
      result.left === 0
        ? 'Ton dossier est prêt.'
        : `Ton dossier est prêt, mais je n'ai pas pu tout retirer de l'ancien endroit (${String(result.left)}) : regarde-y avant d'effacer quoi que ce soit.`,
    )
    return true
  } catch (error) {
    home.failure = `Rien n'a été retiré de l'ancien endroit, mais ça n'a pas marché : ${String(error)}`
    return false
  } finally {
    home.moving = false
    choosing = false
  }
}
