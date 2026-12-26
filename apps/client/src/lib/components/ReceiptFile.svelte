<script lang="ts">
  import Icon from '@letatmedoit/ui/components/icon/Icon.svelte'
  import { Button } from '@letatmedoit/ui/components/ui/button/index.ts'
  import * as Dialog from '@letatmedoit/ui/components/ui/dialog/index.ts'
  import { isTauri } from '@tauri-apps/api/core'
  import { toast } from 'svelte-sonner'
  import { revealInFinder } from '#lib/platform/openLink.ts'
  import { home } from '#lib/storage/home.svelte.ts'
  import ReceiptPreview from './ReceiptPreview.svelte'

  // The receipt as it was given. path: where its file is in the person's folder, once it is kept.
  let { bytes, extension, path }: { bytes: Uint8Array; extension: string; path?: string } = $props()

  async function reveal(file: string) {
    try {
      await revealInFinder(home.folder, file)
    } catch (error) {
      toast(`Le fichier n'a pas pu être montré : ${String(error)}`)
    }
  }
</script>

<div class="flex flex-col gap-2.5">
  <ReceiptPreview {bytes} {extension} />
  <div class="text-muted-foreground flex items-center gap-1 text-xs">
    <span class="min-w-0 flex-1 break-words">{path?.split('/').at(-1) ?? ''}</span>
    <Dialog.Root>
      <Dialog.Trigger>
        {#snippet child({ props })}
          <Button {...props} variant="ghost" size="icon-sm" aria-label="Agrandir le reçu" title="Agrandir">
            <Icon name="magnifer-zoom-in-bold-duotone" class="text-primary size-5.25" />
          </Button>
        {/snippet}
      </Dialog.Trigger>
      <Dialog.Content showCloseButton={false} class="max-h-[calc(100dvh-2rem)] gap-3 overflow-y-auto p-4 sm:max-w-4xl">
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
        <ReceiptPreview {bytes} {extension} />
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
