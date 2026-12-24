<script lang="ts">
  import * as AlertDialog from '@letatmedoit/ui/components/ui/alert-dialog/index.ts'
  import { Button } from '@letatmedoit/ui/components/ui/button/index.ts'
  import * as Item from '@letatmedoit/ui/components/ui/item/index.ts'
  import { Progress } from '@letatmedoit/ui/components/ui/progress/index.ts'
  import { findDuplicate } from '@letatmedoit/core/receipts/duplicates.ts'
  import { goto } from '$app/navigation'
  import { resolve } from '$app/paths'
  import { dropped } from '#lib/droppedFiles.svelte.ts'
  import { describe } from '#lib/receipts/describe.ts'
  import { type Imported, importFile } from '#lib/receipts/importFile.ts'
  import { receiptStore } from '#lib/storage/index.ts'
  import type { StoredReceipt } from '#lib/storage/receiptStore.ts'

  type Result = { name: string } & Imported
  type Duplicate = { draft: StoredReceipt; kept: StoredReceipt }

  let input: HTMLInputElement | undefined = $state()
  let queue: File[] = $state([])
  let total = $state(0)
  let results: Result[] = $state([])
  let duplicates: Duplicate[] = $state([])
  let failure = $state('')
  const busy = $derived(queue.length > 0)

  const STATUS: Record<Result['status'] | 'nothingRead' | 'failed', string> = {
    saved: 'Lu, à vérifier',
    nothingRead: 'Rien lu, à remplir à la main',
    failed: 'La lecture a échoué, à remplir à la main',
    notReceipt: 'Pas un PDF ni une image : pas ajouté',
    notSaved: 'Pas enregistré',
  }
  const statusOf = (result: Result) => {
    if (result.status !== 'saved') return STATUS[result.status]
    const outcome = result.draft.reading?.outcome
    return outcome === 'nothingRead' || outcome === 'failed' ? STATUS[outcome] : STATUS.saved
  }

  async function known() {
    const lists = await Promise.all([receiptStore.list('receipts'), receiptStore.list('drafts')])
    return lists.flatMap((list) => list.receipts)
  }

  // One file after the other: reading is heavy, and the progress stays readable.
  async function importAll(files: File[]) {
    if (files.length === 0) return
    const start = queue.length === 0
    queue.push(...files)
    total += files.length
    if (!start) return
    let others = await known().catch(() => [])
    while (queue.length > 0) {
      const file = queue.at(0)
      if (!file) break
      const imported = await importFile(file, receiptStore)
      results.push({ name: file.name, ...imported })
      if (imported.status === 'saved') {
        const kept = findDuplicate({ id: imported.draft.id, ...imported.draft.fields }, others)
        if (kept) duplicates.push({ draft: imported.draft, kept })
        others = [...others, imported.draft]
      }
      queue.shift()
    }
  }

  $effect(() => {
    if (dropped.files.length === 0) return
    void importAll(dropped.files.splice(0))
  })

  function onchange() {
    void importAll([...(input?.files ?? [])])
    if (input) input.value = ''
  }

  async function typeByHand() {
    const draft: StoredReceipt = { id: crypto.randomUUID(), fields: {} }
    try {
      await receiptStore.save('drafts', draft)
      await goto(resolve('/check/[id]', { id: draft.id }))
    } catch (error) {
      failure = `Le brouillon n'a pas pu être enregistré : ${String(error)}`
    }
  }

  // Thrown away, not deleted: it waits in the trash.
  async function answer(keepBoth: boolean) {
    const duplicate = duplicates.shift()
    if (!duplicate || keepBoth) return
    try {
      await receiptStore.move(duplicate.draft.id, 'drafts', 'trash')
      results = results.filter((result) => result.status !== 'saved' || result.draft.id !== duplicate.draft.id)
    } catch (error) {
      failure = `Le brouillon n'a pas pu être jeté : ${String(error)}`
    }
  }

  const done = $derived(total - queue.length)
  const progress = $derived(busy ? `Lecture du reçu ${String(done + 1)} sur ${String(total)}…` : '')
  const firstDraft = $derived(results.find((result) => result.status === 'saved'))
</script>

<svelte:head>
  <title>Ajouter des reçus</title>
</svelte:head>

<div class="flex flex-col gap-6">
  <h1 class="text-[32px] font-semibold">Ajouter des reçus</h1>
  <p>Photo, PDF ou capture, un ou plusieurs à la fois.</p>

  <div class="flex flex-wrap gap-3">
    <Button size="lg" variant="outline" type="button" onclick={() => input?.click()}>Choisir des fichiers</Button>
    <Button size="lg" variant="outline" type="button" onclick={typeByHand}>Remplir à la main</Button>
  </div>
  <input bind:this={input} type="file" multiple accept="application/pdf,image/*" hidden {onchange} />

  <div aria-live="polite" class="flex flex-col gap-3">
    {#if busy}
      <p>{progress}</p>
      <Progress value={done} max={total} aria-label="Lecture des reçus" />
    {:else if results.length > 0}
      <p>
        {`${String(results.length)} fichier${results.length > 1 ? 's' : ''} traité${results.length > 1 ? 's' : ''}.`}
      </p>
    {/if}
    {#if failure}
      <p class="text-destructive" role="alert">{failure}</p>
    {/if}
  </div>

  {#if results.length > 0}
    <Item.Group>
      {#each results as result, index (index)}
        <Item.Root variant="outline">
          <Item.Content>
            <Item.Title>{result.name}</Item.Title>
            <Item.Description>
              {result.status === 'notSaved' ? `${statusOf(result)} : ${result.error}` : statusOf(result)}
            </Item.Description>
          </Item.Content>
        </Item.Root>
      {/each}
    </Item.Group>
    {#if firstDraft?.status === 'saved' && !busy}
      <div>
        <Button size="lg" href={resolve('/check/[id]', { id: firstDraft.draft.id })}>Vérifier les brouillons</Button>
      </div>
    {/if}
  {/if}
</div>

<AlertDialog.Root open={duplicates.length > 0}>
  <AlertDialog.Content>
    <AlertDialog.Header>
      <AlertDialog.Title>Tu as peut-être déjà ce reçu</AlertDialog.Title>
      <AlertDialog.Description>
        {`Il ressemble à un reçu déjà gardé : ${duplicates[0] ? describe(duplicates[0].kept) : ''}.`}
      </AlertDialog.Description>
    </AlertDialog.Header>
    <AlertDialog.Footer>
      <AlertDialog.Cancel onclick={() => answer(true)}>Garder les deux</AlertDialog.Cancel>
      <AlertDialog.Action onclick={() => answer(false)}>Jeter le nouveau</AlertDialog.Action>
    </AlertDialog.Footer>
  </AlertDialog.Content>
</AlertDialog.Root>
