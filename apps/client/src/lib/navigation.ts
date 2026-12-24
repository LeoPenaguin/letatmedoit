// The four places of the app, in the order of the sidebar and of the « Aller » menu.
export const ADD = { path: '/add', label: 'Ajouter des reçus', accelerator: 'CmdOrCtrl+N' } as const

export const SCREENS = [
  { path: '/', label: 'Mes dons', accelerator: 'CmdOrCtrl+1' },
  { path: '/declare', label: 'Déclarer', accelerator: 'CmdOrCtrl+2' },
  { path: '/settings', label: 'Réglages', accelerator: 'CmdOrCtrl+,' },
] as const

export type Path = typeof ADD.path | (typeof SCREENS)[number]['path']
