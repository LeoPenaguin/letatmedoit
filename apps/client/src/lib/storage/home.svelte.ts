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

export async function openHome() {
  try {
    // A plain browser has no folder to pick: everything stays in memory.
    if (!isTauri()) await folderHome.choose('memory')
    Object.assign(home, { failure: '', ...(await folderHome.open()) })
  } catch (error) {
    Object.assign(home, { status: 'missing', failure: `Tes réglages n'ont pas pu être lus : ${String(error)}` })
  }
}

// Asks for a folder, then brings there what was kept until now. False when nothing changed.
export async function chooseHome({ startAgain = false } = {}) {
  home.failure = ''
  try {
    const folder = await pickFolder('Où veux-tu ranger tes reçus ?')
    if (!folder) return false
    home.moving = true
    const result = await folderHome.choose(folder, { startAgain })
    if (!result) {
      home.failure = `Tes reçus ne sont pas dans « ${folder} ».`
      return false
    }
    Object.assign(home, await folderHome.open())
    toast(
      result.left === 0
        ? 'Tes reçus sont dans ton dossier.'
        : `Tes reçus sont dans ton dossier, sauf ${String(result.left)} que je n'ai pas pu déplacer. ${result.left > 1 ? 'Ils sont restés' : 'Il est resté'} à l'ancien endroit.`,
    )
    return true
  } catch (error) {
    home.failure = `Rien n'a été retiré de l'ancien endroit, mais ça n'a pas marché : ${String(error)}`
    return false
  } finally {
    home.moving = false
  }
}
