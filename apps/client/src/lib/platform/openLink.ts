import { isTauri } from '@tauri-apps/api/core'
import { openUrl, revealItemInDir } from '@tauri-apps/plugin-opener'
import { pathOf } from './files.ts'

// In the browser of the Mac, never in the app's own window. Only impots.gouv.fr pages: see capabilities/.
export const openLink = async (url: string) => (isTauri() ? openUrl(url) : void globalThis.open(url, '_blank'))

// Shows a file of the data folder in the Finder, to attach it to a message. Only in the app.
export const revealInFinder = async (path: string) => revealItemInDir(await pathOf(path))
