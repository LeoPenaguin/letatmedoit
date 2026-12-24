import { isTauri } from '@tauri-apps/api/core'
import { openUrl } from '@tauri-apps/plugin-opener'

// In the browser of the Mac, never in the app's own window. Only impots.gouv.fr pages: see capabilities/.
export const openLink = async (url: string) => (isTauri() ? openUrl(url) : void globalThis.open(url, '_blank'))
