import { isTauri } from '@tauri-apps/api/core'
import { appDataDir } from '@tauri-apps/api/path'
import { openUrl, revealItemInDir } from '@tauri-apps/plugin-opener'
import { pathOf } from './files.ts'

// In the browser of the Mac, never in the app's own window. Only impots.gouv.fr and the source code: see capabilities/.
export const openLink = async (url: string) => (isTauri() ? openUrl(url) : void globalThis.open(url, '_blank'))

// Shows a file of the data folder in the Finder, to attach it to a message. Only in the app.
export const revealInFinder = async (path: string) => revealItemInDir(await pathOf(path))

// The data folder itself, where everything the app keeps is.
export const revealDataFolder = async () => revealItemInDir(await appDataDir())
