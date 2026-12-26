import { describe, expect, test } from 'vitest'
import type { Declaration } from '@letatmedoit/core/tax/declaration.ts'
import { createDeclarationStore } from './declarationStore.ts'
import { type Disk, memoryDisk } from './disk.ts'
import { createHome } from './home.ts'
import { createReceiptStore, type StoredReceipt } from './receiptStore.ts'
import { createSettingsStore } from './settingsStore.ts'

const bytes = (text: string) => new TextEncoder().encode(text)
const text = (value: Uint8Array | undefined) => new TextDecoder().decode(value)

const RECEIPT: StoredReceipt = {
  id: 'r1',
  fields: { organization: 'Croix-Rouge', amountCents: 5000, date: '2025-03-12' },
  originalExtension: 'pdf',
}
const DECLARATION = { taxYear: 2024, declaredOn: '2025-05-02', boxes: [] } as unknown as Declaration

// A Mac: the app's data folder, and folders the person can pick, plug and unplug.
function mac() {
  const old = memoryDisk()
  const folders = new Map<string, Disk>()
  const diskAt = (folder: string) => {
    const disk = folders.get(folder) ?? memoryDisk()
    folders.set(folder, disk)
    return disk
  }
  const start = () => createHome({ settings: createSettingsStore(old), old, diskAt })
  return { old, folders, diskAt, start }
}

async function oldApp({ old }: ReturnType<typeof mac>) {
  const store = createReceiptStore(old)
  // Written as version 0.4.0 did: the file beside receipt.json.
  await old.write('receipts/r1/original.pdf', bytes('%PDF kept'))
  await old.write('receipts/r1/receipt.json', bytes(JSON.stringify({ schemaVersion: 1, ...RECEIPT })))
  await store.save('drafts', { ...RECEIPT, id: 'd1' }, bytes('%PDF draft'))
  await store.save('trash', { ...RECEIPT, id: 't1' }, bytes('%PDF thrown'))
  await createDeclarationStore(old).save(DECLARATION)
}

test('asks nothing and keeps nothing before the choice', async () => {
  const home = mac().start()
  expect(await home.open()).toEqual({ status: 'none', folder: '' })
  expect((await home.receipts.list('receipts')).receipts).toEqual([])
  await expect(home.receipts.save('drafts', RECEIPT)).rejects.toThrow('pas encore choisi')
})

test('remembers the folder', async () => {
  const device = mac()
  expect(await device.start().choose('/Reçus')).toEqual({ left: 0 })
  expect(await device.start().open()).toEqual({ status: 'ready', folder: '/Reçus' })
})

describe('receipts from before the choice', () => {
  test('all move to the folder, and leave the old place', async () => {
    const device = mac()
    await oldApp(device)
    const home = device.start()
    expect((await home.open()).status).toBe('old')
    expect(await home.choose('/Reçus')).toEqual({ left: 0 })
    expect(text(await device.diskAt('/Reçus').read('2025/2025-03-12 Croix-Rouge.pdf'))).toBe('%PDF kept')
    const [draft] = (await home.receipts.list('drafts')).receipts
    expect(text(await home.receipts.original('drafts', draft))).toBe('%PDF draft')
    expect((await home.receipts.list('trash')).receipts).toHaveLength(1)
    expect((await home.declarations.all()).get(2024)).toEqual(DECLARATION)
    for (const path of ['receipts', 'drafts', 'trash', 'declarations.json']) {
      expect(await device.old.exists(path), path).toBe(false)
    }
  })

  test('stay where they are when the copy fails, and can move later', async () => {
    const device = mac()
    await oldApp(device)
    const full: Disk = {
      ...device.diskAt('/Reçus'),
      write: async (path, content) =>
        path.includes('drafts') ? Promise.reject(new Error('disk full')) : device.diskAt('/Reçus').write(path, content),
    }
    const home = createHome({ settings: createSettingsStore(device.old), old: device.old, diskAt: () => full })
    await expect(home.choose('/Reçus')).rejects.toThrow('disk full')
    expect(await device.old.exists('receipts/r1/original.pdf')).toBe(true)
    const again = device.start()
    expect((await again.open()).status).toBe('old')
    expect(await again.choose('/Reçus')).toEqual({ left: 0 })
    expect((await again.receipts.list('receipts')).receipts).toHaveLength(1)
  })

  test('stay when the copy is not the same once read again', async () => {
    const device = mac()
    await oldApp(device)
    const disk = device.diskAt('/Reçus')
    const lossy: Disk = {
      ...disk,
      read: async (path) => (path.startsWith('2025/') ? bytes('damaged') : disk.read(path)),
    }
    const home = createHome({ settings: createSettingsStore(device.old), old: device.old, diskAt: () => lossy })
    expect(await home.choose('/Reçus')).toEqual({ left: 1 })
    expect(text(await device.old.read('receipts/r1/original.pdf'))).toBe('%PDF kept')
  })

  test('stay when they cannot be read', async () => {
    const device = mac()
    await oldApp(device)
    await device.old.write('receipts/bad/receipt.json', bytes('{'))
    expect(await device.start().choose('/Reçus')).toEqual({ left: 1 })
    expect(await device.old.exists('receipts/bad/receipt.json')).toBe(true)
  })
})

test('moves everything to another folder, and touches nothing else in the first', async () => {
  const device = mac()
  const home = device.start()
  await home.choose('/A')
  await device.diskAt('/A').write('2025/theirs.pdf', bytes('theirs'))
  await home.receipts.save('receipts', { ...RECEIPT, originalName: 'scan.pdf' }, bytes('%PDF'))
  expect(await home.choose('/B')).toEqual({ left: 0 })
  expect(text(await device.diskAt('/B').read('2025/scan.pdf'))).toBe('%PDF')
  expect(await device.diskAt('/A').exists('2025/scan.pdf')).toBe(false)
  expect(text(await device.diskAt('/A').read('2025/theirs.pdf'))).toBe('theirs')
})

test('loses nothing when the same folder is picked under another spelling', async () => {
  const device = mac()
  const home = device.start()
  await home.choose('/reçus')
  await home.receipts.save('receipts', RECEIPT, bytes('%PDF'))
  device.folders.set('/Reçus', device.diskAt('/reçus'))
  expect(await home.choose('/Reçus')).toEqual({ left: 0 })
  const [kept] = (await home.receipts.list('receipts')).receipts
  expect(kept.id).toBe('r1')
  expect(text(await device.diskAt('/Reçus').read('2025/2025-03-12 Croix-Rouge.pdf'))).toBe('%PDF')
  expect((await home.open()).folder).toBe('/Reçus')
})

test('uses the new folder even when the old one cannot be emptied', async () => {
  const device = mac()
  await oldApp(device)
  const locked: Disk = { ...device.old, remove: async () => Promise.reject(new Error('read only')) }
  const home = createHome({ settings: createSettingsStore(device.old), old: locked, diskAt: device.diskAt })
  expect(await home.choose('/Reçus')).toEqual({ left: 3 })
  expect((await home.open()).status).toBe('ready')
})

test('joins a folder already used on another device', async () => {
  const first = mac()
  await first.start().choose('/Cloud')
  const kept = first.start()
  await kept.open()
  await kept.receipts.save('receipts', RECEIPT, bytes('%PDF'))
  const second = mac()
  second.folders.set('/iCloud', first.diskAt('/Cloud'))
  const home = second.start()
  await home.choose('/iCloud')
  expect((await home.receipts.list('receipts')).receipts.map(({ id }) => id)).toEqual(['r1'])
})

describe('a folder that went away', () => {
  async function unplugged() {
    const device = mac()
    const before = device.start()
    await before.choose('/Disque')
    await before.receipts.save('receipts', RECEIPT, bytes('%PDF'))
    const disk = device.diskAt('/Disque')
    device.folders.delete('/Disque')
    const home = device.start()
    return { device, disk, home, opened: await home.open() }
  }

  test('is reported, and never made again', async () => {
    const { device, home, opened } = await unplugged()
    expect(opened).toEqual({ status: 'missing', folder: '/Disque' })
    await expect(home.receipts.list('receipts')).rejects.toThrow('introuvable')
    await expect(home.receipts.save('drafts', RECEIPT)).rejects.toThrow('introuvable')
    expect(await device.diskAt('/Disque').exists('.letatmedoit')).toBe(false)
  })

  test('is found again under another name', async () => {
    const { device, disk, home } = await unplugged()
    device.folders.set('/Renommé', disk)
    expect(await home.choose('/Renommé')).toEqual({ left: 0 })
    expect((await home.receipts.list('receipts')).receipts).toHaveLength(1)
  })

  test.each(['/Neuf', '/Disque'])('can be replaced by a new one, %s', async (folder) => {
    const { home } = await unplugged()
    expect(await home.choose(folder)).toEqual({ left: 0 })
    expect(await home.open()).toEqual({ status: 'ready', folder })
    await home.receipts.save('receipts', RECEIPT, bytes('%PDF'))
    expect((await home.receipts.list('receipts')).receipts).toHaveLength(1)
  })

  test('is noticed while the app is open', async () => {
    const device = mac()
    const home = device.start()
    await home.choose('/Reçus')
    await device.diskAt('/Reçus').remove('.letatmedoit')
    expect(await home.open()).toEqual({ status: 'missing', folder: '/Reçus' })
  })
})
