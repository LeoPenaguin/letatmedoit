import { expect, test } from 'vitest'
import { folderName } from './folderName.ts'

test('names a folder as the Finder does', () => {
  expect(folderName('/Users/x/Documents/Reçus')).toBe('Documents › Reçus')
  expect(folderName('/Users/x/Library/Mobile Documents/com~apple~CloudDocs/Dons')).toBe('iCloud Drive › Dons')
  expect(folderName('/Volumes/Disque/Dons')).toBe('Volumes › Disque › Dons')
})
