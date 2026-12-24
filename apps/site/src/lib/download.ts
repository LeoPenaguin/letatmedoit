// Where each system stands. Only the Mac app exists; the others say « Bientôt ».
export const REPOSITORY = 'https://github.com/LeoPenaguin/letatmedoit'
// ponytail: the .dmg is not attached to a release yet (publishing waits for a go-ahead); this page will hold it.
export const MAC_DOWNLOAD = `${REPOSITORY}/releases/latest`

export type System = { id: 'mac' | 'windows' | 'linux' | 'ios' | 'android'; name: string; ready: boolean }

export const SYSTEMS: System[] = [
  { id: 'mac', name: 'Mac', ready: true },
  { id: 'windows', name: 'Windows', ready: false },
  { id: 'linux', name: 'Linux', ready: false },
  { id: 'ios', name: 'iPhone et iPad', ready: false },
  { id: 'android', name: 'Android', ready: false },
]

// The visitor's system from the browser's user agent, or undefined. iPhone and iPad first: their agent also says Mac.
export function detectSystem(userAgent: string): System['id'] | undefined {
  if (/iPhone|iPad|iPod/u.test(userAgent)) return 'ios'
  if (userAgent.includes('Android')) return 'android'
  if (/Macintosh|Mac OS X/u.test(userAgent)) return 'mac'
  if (userAgent.includes('Windows')) return 'windows'
  if (userAgent.includes('Linux')) return 'linux'
  return undefined
}

// The detected system first, the others after in their usual order.
export const ordered = (detected: System['id'] | undefined) =>
  detected
    ? [...SYSTEMS].sort((first, second) => Number(second.id === detected) - Number(first.id === detected))
    : SYSTEMS
