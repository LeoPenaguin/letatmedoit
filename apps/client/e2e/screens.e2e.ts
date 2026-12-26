import { expect, test } from '@playwright/test'

const SCREENS = [
  { path: '/', title: "Combien l'État vous doit-il ?" },
  { path: '/donations', title: 'Tous les dons' },
  { path: '/donations/unknown', title: 'Don introuvable' },
  { path: '/check', title: 'À vérifier' },
  { path: '/donations/unknown/edit', title: 'Don introuvable' },
  { path: '/check/unknown', title: 'Reçu introuvable' },
  { path: '/declare/2025', title: 'Déclarer mes dons 2025' },
  { path: '/settings', title: 'Réglages' },
]

// A screen that breaks shows « 500 Internal Error » in place of its title.
test('opens every screen', async ({ page }) => {
  for (const { path, title } of SCREENS) {
    await page.goto(path)
    await expect.soft(page.getByRole('heading', { level: 1, name: title, exact: true }), path).toBeVisible()
  }
})
