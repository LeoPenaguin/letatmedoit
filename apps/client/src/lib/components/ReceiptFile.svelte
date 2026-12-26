<script lang="ts">
  import Icon from '@letatmedoit/ui/components/icon/Icon.svelte'
  import { Button } from '@letatmedoit/ui/components/ui/button/index.ts'
  import * as Dialog from '@letatmedoit/ui/components/ui/dialog/index.ts'
  import { isTauri } from '@tauri-apps/api/core'
  import { toast } from 'svelte-sonner'
  import { donations } from '#lib/donations.svelte.ts'
  import { revealInFinder } from '#lib/platform/openLink.ts'
  import { home } from '#lib/storage/home.svelte.ts'
  import { receiptStore } from '#lib/storage/index.ts'
  import type { Shelf } from '#lib/storage/receiptStore.ts'
  import ReceiptPreview from './ReceiptPreview.svelte'

  // The receipt as it was given.
  let { id, shelf }: { id: string; shelf: Exclude<Shelf, 'trash'> } = $props()

  // Only a kept receipt has its file in the person's folder.
  const path = $derived(shelf === 'receipts' ? donations.originals.get(id) : undefined)

  async function open(wanted: string, from: typeof shelf) {
    const stored = (await receiptStore.list(from)).receipts.find((receipt) => receipt.id === wanted)
    if (!stored?.originalExtension) return undefined
    const bytes = await receiptStore.original(from, stored)
    if (!bytes) throw new Error("il n'est plus dans votre dossier")
    return { bytes, extension: stored.originalExtension, name: stored.originalName ?? '' }
  }

  async function reveal(file: string) {
    try {
      await revealInFinder(home.folder, file)
    } catch (error) {
      toast(`Le fichier n'a pas pu être montré : ${String(error)}`)
    }
  }
</script>

{#await open(id, shelf)}
  <p class="text-muted-foreground" aria-live="polite">Ouverture du reçu…</p>
{:then file}
  {#if file}
    <div class="flex flex-col gap-2.5">
      <ReceiptPreview bytes={file.bytes} extension={file.extension} />
      <div class="text-muted-foreground flex items-center gap-1 text-xs">
        <span class="min-w-0 flex-1 break-words">{path?.split('/').at(-1) ?? file.name}</span>
        <Dialog.Root>
          <Dialog.Trigger>
            {#snippet child({ props })}
              <Button {...props} variant="ghost" size="icon-sm" aria-label="Agrandir le reçu" title="Agrandir">
                <Icon name="magnifer-zoom-in-bold-duotone" class="text-primary size-5.25" />
              </Button>
            {/snippet}
          </Dialog.Trigger>
          <Dialog.Content
            showCloseButton={false}
            class="max-h-[calc(100dvh-2rem)] gap-3 overflow-y-auto p-4 sm:max-w-4xl"
          >
            <div class="flex items-center justify-between">
              <Dialog.Title>Le reçu</Dialog.Title>
              <Dialog.Close>
                {#snippet child({ props })}
                  <Button {...props} variant="ghost" size="icon-sm" aria-label="Fermer" title="Fermer">
                    <Icon name="close-circle-bold" class="text-primary size-5.25" />
                  </Button>
                {/snippet}
              </Dialog.Close>
            </div>
            <ReceiptPreview bytes={file.bytes} extension={file.extension} />
          </Dialog.Content>
        </Dialog.Root>
        {#if path && isTauri()}
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Montrer dans le Finder"
            title="Montrer dans le Finder"
            onclick={() => reveal(path)}
          >
            <Icon name="folder-open-bold-duotone" class="text-primary size-5.25" />
          </Button>
        {/if}
      </div>
    </div>
  {:else}
    <p class="text-muted-foreground">Don rempli à la main, sans fichier.</p>
  {/if}
{:catch error}
  <p role="alert" class="text-destructive">{`Le reçu n'a pas pu être ouvert : ${String(error)}`}</p>
{/await}
