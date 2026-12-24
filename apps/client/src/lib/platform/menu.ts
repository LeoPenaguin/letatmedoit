// The Mac menu bar, in French, with the usual items and shortcuts, plus a way to each screen.
import { Menu } from '@tauri-apps/api/menu'
import { ADD, type Path, SCREENS } from '#lib/navigation.ts'
import { zoom } from './zoom.ts'

const APP_NAME = "L'État me doit"

const EDIT = {
  text: 'Édition',
  items: [
    { item: 'Undo', text: 'Annuler' },
    { item: 'Redo', text: 'Rétablir' },
    { item: 'Separator' },
    { item: 'Cut', text: 'Couper' },
    { item: 'Copy', text: 'Copier' },
    { item: 'Paste', text: 'Coller' },
    { item: 'SelectAll', text: 'Tout sélectionner' },
  ],
}

const VIEW = {
  text: 'Présentation',
  items: [
    { text: 'Agrandir', accelerator: 'CmdOrCtrl+=', action: () => void zoom('in') },
    { text: 'Réduire', accelerator: 'CmdOrCtrl+-', action: () => void zoom('out') },
    { text: 'Taille normale', accelerator: 'CmdOrCtrl+0', action: () => void zoom('reset') },
  ],
}

const WINDOW = {
  text: 'Fenêtre',
  items: [
    { item: 'Minimize', text: 'Placer dans le Dock' },
    { item: 'Zoom', text: 'Zoom' },
    { item: 'Fullscreen', text: 'Plein écran' },
    { item: 'Separator' },
    { item: 'BringAllToFront', text: 'Tout ramener au premier plan' },
  ],
}

export async function installMenu(go: (path: Path) => void) {
  const menu = await Menu.new({
    items: [
      {
        text: APP_NAME,
        items: [
          { item: { About: null }, text: `À propos de ${APP_NAME}` },
          { item: 'Separator' },
          { text: 'Réglages…', accelerator: 'CmdOrCtrl+,', action: () => go('/settings') },
          { item: 'Separator' },
          { item: 'Services', text: 'Services' },
          { item: 'Separator' },
          { item: 'Hide', text: `Masquer ${APP_NAME}` },
          { item: 'HideOthers', text: 'Masquer les autres' },
          { item: 'ShowAll', text: 'Tout afficher' },
          { item: 'Separator' },
          { item: 'Quit', text: `Quitter ${APP_NAME}` },
        ],
      },
      {
        text: 'Fichier',
        items: [
          { text: `${ADD.label}…`, accelerator: ADD.accelerator, action: () => go(ADD.path) },
          { item: 'Separator' },
          { item: 'CloseWindow', text: 'Fermer la fenêtre' },
        ],
      },
      EDIT,
      VIEW,
      {
        text: 'Aller',
        items: SCREENS.filter(({ path }) => path !== '/settings').map(({ path, label, accelerator }) => ({
          text: label,
          accelerator,
          action: () => go(path),
        })),
      },
      WINDOW,
    ],
  })
  await menu.setAsAppMenu()
}
