// The places of the app, in the order of the sidebar and of the « Aller » menu.
export const ADD = { path: '/check', label: 'Ajouter des reçus', accelerator: 'CmdOrCtrl+N' } as const

export const SCREENS = [
  { path: '/', label: "Vue d'ensemble", accelerator: 'CmdOrCtrl+1' },
  { path: '/donations', label: 'Tous les dons', accelerator: 'CmdOrCtrl+2' },
  { path: '/check', label: 'À vérifier', accelerator: 'CmdOrCtrl+3' },
] as const

export const SETTINGS = { path: '/settings', label: 'Réglages' } as const

export type Path = typeof ADD.path | (typeof SCREENS)[number]['path'] | typeof SETTINGS.path
