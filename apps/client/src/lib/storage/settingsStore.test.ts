import { expect, test } from 'vitest'
import { memoryDisk } from './disk.ts'
import { createSettingsStore } from './settingsStore.ts'

test('keeps the settings, and never overwrites a file it cannot read', async () => {
  const disk = memoryDisk()
  const settings = createSettingsStore(disk)
  expect(await settings.get()).toEqual({})
  await settings.set({ copyFolder: '/Users/test/Reçus' })
  expect(await createSettingsStore(disk).get()).toEqual({ copyFolder: '/Users/test/Reçus' })
  await settings.set({})
  expect(await settings.get()).toEqual({})
  await disk.write('settings.json', new TextEncoder().encode('{"schemaVersion":7}'))
  await expect(settings.set({ copyFolder: '/x' })).rejects.toThrow('format connu')
})
