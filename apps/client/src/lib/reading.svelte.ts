import { findDuplicate } from '@letatmedoit/core/receipts/duplicates.ts'
import { goto } from '$app/navigation'
import { resolve } from '$app/paths'
import { refresh } from './donations.svelte.ts'
import { importFile } from './receipts/importFile.ts'
import { home } from './storage/home.svelte.ts'
import { receiptStore } from './storage/index.ts'
import type { StoredReceipt } from './storage/receiptStore.ts'

type Reading = {
  queue: File[] // the first one is being read
  done: number // since the queue was last empty
  byHand: boolean // a donation to type waits for the folder to be chosen
  problems: { id: string; name: string; text: string }[] // files that gave no draft
  duplicates: { draft: StoredReceipt; kept: StoredReceipt }[]
}

// The files given to the app. It belongs to the window: reading goes on from one screen to the next.
export const reading: Reading = $state({ queue: [], done: 0, byHand: false, problems: [], duplicates: [] })

const problem = (name: string, text: string) => {
  reading.problems.push({ id: crypto.randomUUID(), name, text })
}

async function known() {
  const lists = await Promise.all([receiptStore.list('receipts'), receiptStore.list('drafts')])
  return lists.flatMap((list) => list.receipts)
}

async function readFile(file: File) {
  const others: StoredReceipt[] = await known().catch(() => [])
  const imported = await importFile(file, receiptStore)
  if (imported.status === 'notReceipt') problem(file.name, 'Ni un PDF ni une image : pas ajouté.')
  else if (imported.status === 'notSaved') problem(file.name, `Pas enregistré : ${imported.error}`)
  else
    for (const draft of imported.drafts) {
      const kept = findDuplicate({ id: draft.id, ...draft.fields }, others)
      if (kept) reading.duplicates.push({ draft, kept })
      others.push(draft)
    }
}

async function typeOne() {
  const draft: StoredReceipt = { id: crypto.randomUUID(), fields: {} }
  try {
    await receiptStore.save('drafts', draft)
    await refresh()
    await goto(resolve('/check/[id]', { id: draft.id }))
  } catch (error) {
    problem('Don à remplir à la main', `Pas enregistré : ${String(error)}`)
  }
}

let busy = false

// One file after the other: reading is heavy. Nothing starts before there is a folder to keep the receipts in.
export async function readWaiting() {
  if (busy || home.status !== 'ready') return
  busy = true
  try {
    if (reading.byHand) {
      reading.byHand = false
      await typeOne()
    }
    for (;;) {
      const file = reading.queue.at(0)
      if (!file) break
      await readFile(file).catch((error: unknown) => {
        problem(file.name, `Pas lu : ${String(error)}`)
      })
      reading.queue.shift()
      reading.done += 1
      await refresh()
    }
    reading.done = 0
  } finally {
    busy = false
  }
}

export function addFiles(files: Iterable<File>) {
  const given = [...files]
  if (given.length === 0) return
  reading.queue.push(...given)
  void goto(resolve('/check'))
  void readWaiting()
}

export function typeByHand() {
  reading.byHand = true
  void readWaiting()
}

// Kept here: WebKit can forget an input that is nowhere in the page before a file is chosen.
let input: HTMLInputElement | undefined

export function pickFiles() {
  input = document.createElement('input')
  Object.assign(input, { type: 'file', multiple: true, accept: 'application/pdf,image/*' })
  input.addEventListener('change', () => {
    addFiles(input?.files ?? [])
  })
  input.click()
}

// Thrown away, not deleted: it waits in the trash.
export async function answerDuplicate(keepBoth: boolean) {
  const duplicate = reading.duplicates.shift()
  if (!duplicate || keepBoth) return
  try {
    await receiptStore.move(duplicate.draft.id, 'drafts', 'trash')
    await refresh()
  } catch (error) {
    problem(duplicate.draft.originalName ?? '', `Pas mis à la corbeille : ${String(error)}`)
  }
}
