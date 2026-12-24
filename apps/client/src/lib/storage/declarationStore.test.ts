import type { Declaration } from '@letatmedoit/core/tax/declaration.ts'
import { expect, test } from 'vitest'
import { memoryDisk } from './disk.ts'
import { createDeclarationStore } from './declarationStore.ts'

const declaration = (taxYear: number): Declaration => ({
  taxYear,
  declaredOn: '2026-05-02',
  rulesVersion: `${String(taxYear)}.1`,
  boxes: [{ box: '7UF', amountCents: 10_000 }],
  reductionCents: 6600,
})

test('keeps declarations as they were, and forgets one on demand', async () => {
  const disk = memoryDisk()
  const store = createDeclarationStore(disk)
  expect(await store.all()).toEqual(new Map())
  await store.save(declaration(2024))
  await store.save(declaration(2025))
  await store.save({ ...declaration(2025), declaredOn: '2026-05-03' })
  expect([...(await createDeclarationStore(disk).all()).values()]).toEqual([
    declaration(2024),
    { ...declaration(2025), declaredOn: '2026-05-03' },
  ])
  await store.remove(2024)
  expect([...(await store.all()).keys()]).toEqual([2025])
  expect(await disk.read('declarations.json.tmp')).toBeUndefined()
})

test('never overwrites a file it cannot read', async () => {
  const disk = memoryDisk()
  await disk.write('declarations.json', new TextEncoder().encode('{"schemaVersion":99}'))
  const store = createDeclarationStore(disk)
  await expect(store.save(declaration(2025))).rejects.toThrow("declarations.json n'est pas dans un format connu")
  await disk.write('declarations.json', new TextEncoder().encode('{'))
  await expect(store.all()).rejects.toThrow(SyntaxError)
  expect(new TextDecoder().decode(await disk.read('declarations.json'))).toBe('{')
})
