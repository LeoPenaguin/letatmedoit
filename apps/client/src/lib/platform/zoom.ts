// The size of everything in the window, from the menu: without it, the Mac gives no way to enlarge the text here.
import { getCurrentWebview } from '@tauri-apps/api/webview'

const STORAGE_KEY = 'zoom'
export const ZOOM_LEVELS = [1, 1.25, 1.5, 1.75, 2, 2.5, 3]

// The next level up or down, or the same one at either end.
export const nextZoom = (current: number, direction: 'in' | 'out') =>
  (direction === 'in'
    ? ZOOM_LEVELS.find((level) => level > current)
    : ZOOM_LEVELS.findLast((level) => level < current)) ?? current

// Kept in the app's own storage, like the appearance. Anything unknown counts as the usual size.
const kept = () => {
  const level = Number(localStorage.getItem(STORAGE_KEY))
  return ZOOM_LEVELS.includes(level) ? level : 1
}

export const restoreZoom = async () => getCurrentWebview().setZoom(kept())

export async function zoom(direction: 'in' | 'out' | 'reset') {
  const level = direction === 'reset' ? 1 : nextZoom(kept(), direction)
  await getCurrentWebview().setZoom(level)
  localStorage.setItem(STORAGE_KEY, String(level))
}
