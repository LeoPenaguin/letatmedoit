<script lang="ts">
  import Icon from '@letatmedoit/ui/components/icon/Icon.svelte'
  import { Button } from '@letatmedoit/ui/components/ui/button/index.ts'
  import type { Receipt } from '@letatmedoit/core/receipts/receipt.ts'
  import { toast } from 'svelte-sonner'
  import { goto } from '$app/navigation'
  import { resolve } from '$app/paths'
  import { page } from '$app/state'
  import ReceiptFile from '#lib/components/ReceiptFile.svelte'
  import ReceiptForm from '#lib/components/ReceiptForm.svelte'
  import { donations, refresh } from '#lib/donations.svelte.ts'
  import { throwAway } from '#lib/receipts/throwAway.ts'
  import { receiptStore } from '#lib/storage/index.ts'

  const index = $derived(donations.drafts.findIndex(({ id }) => id === page.params.id))
  const draft = $derived(donations.drafts.at(index === -1 ? donations.drafts.length : index))
  const title = $derived(draft ? (draft.originalName ?? 'Don rempli à la main') : 'Reçu introuvable')
  const hrefOf = (position: number) => {
    const id = donations.drafts[position]?.id
    return id && resolve('/check/[id]', { id })
  }

  // The one after, or the first of those left behind. Nothing left: back to the overview, where the amount has grown.
  async function next() {
    const { drafts } = donations
    const after = drafts.at(index + 1 < drafts.length ? index + 1 : 0)
    await goto(after && after !== draft ? resolve('/check/[id]', { id: after.id }) : resolve('/'))
  }

  async function save({ id, ...fields }: Receipt) {
    if (!draft) return
    // Saved as a draft first, then moved: a cut in between leaves a complete draft, never half a receipt.
    await receiptStore.save('drafts', { ...draft, fields })
    await receiptStore.move(id, 'drafts', 'receipts')
    await next()
    await refresh()
  }

  async function remove() {
    if (!draft) return
    const { id } = draft
    try {
      await next()
      await throwAway(id, 'drafts')
    } catch (error) {
      toast(`Le reçu n'a pas pu être jeté : ${String(error)}`)
    }
  }
</script>

<svelte:head>
  <title>{title}</title>
</svelte:head>

{#snippet step(href: string | undefined, name: 'alt-arrow-left-linear' | 'alt-arrow-right-linear', label: string)}
  <Button variant="ghost" size="icon-sm" {href} disabled={!href} aria-label={label} title={label}>
    <Icon {name} class="text-primary size-5.25" />
  </Button>
{/snippet}

{#if draft}
  <header data-tauri-drag-region class="flex min-h-13 shrink-0 flex-wrap items-center gap-1 pr-4 pl-7 max-sm:pl-4">
    <Button variant="ghost" size="control" href={resolve('/check')} class="-ml-3 lg:hidden">
      <Icon name="alt-arrow-left-linear" />À vérifier
    </Button>
    <h1 class="min-w-40 flex-1 text-[15px] font-semibold break-words">{title}</h1>
    <div class="flex items-center gap-1">
      <span class="text-muted-foreground mr-1 text-xs">
        {`${String(index + 1)} sur ${String(donations.drafts.length)}`}
      </span>
      {@render step(hrefOf(index - 1), 'alt-arrow-left-linear', 'Reçu précédent')}
      {@render step(hrefOf(index + 1), 'alt-arrow-right-linear', 'Reçu suivant')}
      <Button
        variant="ghost"
        size="icon-sm"
        onclick={remove}
        aria-label="Mettre à la corbeille"
        title="Mettre à la corbeille"
      >
        <Icon name="trash-bin-minimalistic-bold-duotone" class="text-primary size-5.25" />
      </Button>
    </div>
  </header>
  <div class="@container px-7 pt-2 pb-6 max-sm:px-4">
    <div class="grid items-start gap-7 @xl:grid-cols-2">
      {#key draft.id}
        <div class="@container min-w-0">
          <ReceiptForm stored={draft} onsave={save}>
            {#snippet actions()}
              <Button size="control" type="submit">Enregistrer et continuer</Button>
              <Button size="control" variant="outline" onclick={next}>Ignorer</Button>
            {/snippet}
          </ReceiptForm>
        </div>
        <div class="min-w-0"><ReceiptFile id={draft.id} shelf="drafts" /></div>
      {/key}
    </div>
  </div>
{:else if donations.loaded}
  <div class="flex flex-col gap-3 px-7 pt-13 max-sm:px-4">
    <h1 class="text-[21px] font-semibold">{title}</h1>
    <p>Ce reçu n'est plus à vérifier. S'il a été supprimé, il attend dans la corbeille, dans les réglages.</p>
  </div>
{/if}
