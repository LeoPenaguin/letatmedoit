import { isTauri } from '@tauri-apps/api/core'
import { appDataDir } from '@tauri-apps/api/path'
import { openPath, openUrl, revealItemInDir } from '@tauri-apps/plugin-opener'
import { pathOf, tauriDisk } from './files.ts'

// In the browser of the Mac, never in the app's own window. Only impots.gouv.fr and the source code: see capabilities/.
export const openLink = async (url: string) => (isTauri() ? openUrl(url) : void globalThis.open(url, '_blank'))

// Shows a file of the data folder in the Finder, to attach it to a message. Only in the app.
export const revealInFinder = async (path: string) => revealItemInDir(await pathOf(path))

// The data folder itself, where everything the app keeps is.
export const revealDataFolder = async () => revealItemInDir(await appDataDir())

// Opens an iCalendar file in Calendar, which asks before adding anything. In a browser, it is downloaded.
export async function openCalendar(name: string, content: string) {
  if (!isTauri()) {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([content], { type: 'text/calendar' }))
    link.download = `${name}.ics`
    link.click()
    URL.revokeObjectURL(link.href)
    return
  }
  const path = `calendrier/${name}.ics`
  await tauriDisk.write(path, new TextEncoder().encode(content))
  await openPath(await pathOf(path))
}
