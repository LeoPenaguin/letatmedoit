<script lang="ts">
  import Icon, { type IconName } from '@letatmedoit/ui/components/icon/Icon.svelte'
  import { Button } from '@letatmedoit/ui/components/ui/button/index.ts'
  import { resolve } from '$app/paths'
  import { page } from '$app/state'
  import { donations } from '#lib/donations.svelte.ts'
  import { reading, typeByHand } from '#lib/reading.svelte.ts'
  import { hasQuestion } from '#lib/receipts/checkForm.ts'
  import DropZone from './DropZone.svelte'
  import StateBadge from './StateBadge.svelte'

  // The title of the screen when the list is the screen, a part of it otherwise.
  let { isScreen, class: className = '' }: { isScreen: boolean; class?: string } = $props()

  const iconOf = (extension: string | undefined): IconName => {
    if (!extension) return 'pen-bold-duotone'
    return extension === 'pdf' ? 'document-text-bold-duotone' : 'gallery-bold-duotone'
  }
  const total = $derived(reading.done + reading.queue.length)
</script>

<section aria-labelledby="to-check" class={['border-border flex min-h-0 flex-col', className]}>
  <header data-tauri-drag-region class="flex h-13 shrink-0 items-center px-4.5">
    <svelte:element this={isScreen ? 'h1' : 'h2'} id="to-check" class="text-[15px] font-semibold">
      À vérifier
    </svelte:element>
  </header>
  <div class="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto pb-3 max-sm:overflow-visible">
    <div class="flex flex-col px-3"><DropZone size="medium" /></div>
    <p class="sr-only" aria-live="polite">
      {reading.queue.length > 0 ? `Lecture du reçu ${String(reading.done + 1)} sur ${String(total)}` : ''}
    </p>
    <ul>
      {#each donations.drafts as draft (draft.id)}
        {@const chosen = page.params.id === draft.id}
        {@const name = draft.originalName ?? 'Rempli à la main'}
        <li>
          <a
            href={resolve('/check/[id]', { id: draft.id })}
            aria-current={chosen ? 'page' : undefined}
            class={[
              'mx-2 flex min-h-14.5 items-center gap-2.75 rounded-md px-3 py-1.5 leading-[1.35]',
              chosen ? 'bg-chosen' : 'hover:bg-muted/50',
            ]}
          >
            <Icon name={iconOf(draft.originalExtension)} class="text-primary size-5.25" />
            <span class="flex min-w-0 flex-1 flex-col">
              <span class="truncate font-medium" title={draft.fields.organization ?? name}>
                {draft.fields.organization ?? name}
              </span>
              {#if draft.fields.organization}
                <span class="text-muted-foreground truncate text-xs" title={name}>{name}</span>
              {/if}
            </span>
            {#if hasQuestion(draft)}
              <StateBadge tone="attention" text="Une question" />
            {:else}
              <StateBadge tone="success" text="Prêt" />
            {/if}
          </a>
        </li>
      {/each}
      {#each reading.queue as file, index (index)}
        {@const isPhoto = file.type.startsWith('image/')}
        <li class="mx-2 flex min-h-14.5 items-center gap-2.75 px-3 py-1.5 leading-[1.35]">
          <Icon name={iconOf(isPhoto ? 'image' : 'pdf')} class="text-primary size-5.25" />
          <span class="flex min-w-0 flex-1 flex-col">
            <span class="truncate font-medium" title={file.name}>{file.name}</span>
            <span class="text-muted-foreground text-xs">{isPhoto ? 'Photo' : 'PDF'}</span>
          </span>
          <StateBadge tone="reading" text={index === 0 ? 'Lecture' : 'En attente'} />
        </li>
      {/each}
    </ul>
    <ul aria-label="Fichiers pas ajoutés" role="alert" class="empty:hidden">
      {#each reading.problems as { id, name, text } (id)}
        <li class="mx-2 flex items-center gap-2.75 px-3 py-1.5 leading-[1.35]">
          <Icon name="danger-triangle-bold-duotone" class="text-attention size-5.25" />
          <span class="flex min-w-0 flex-1 flex-col">
            <span class="truncate font-medium" title={name}>{name}</span>
            <span class="text-attention text-xs break-words">{text}</span>
          </span>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Fermer le message sur ${name}`}
            title="Fermer"
            onclick={() => (reading.problems = reading.problems.filter((problem) => problem.id !== id))}
          >
            <Icon name="close-circle-bold" class="text-primary size-5.25" />
          </Button>
        </li>
      {/each}
    </ul>
    <div class="px-2">
      <Button variant="ghost" size="control" onclick={typeByHand}>
        <Icon name="pen-bold-duotone" />Remplir un don à la main
      </Button>
    </div>
  </div>
</section>
