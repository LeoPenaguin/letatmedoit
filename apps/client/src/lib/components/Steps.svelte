<script lang="ts">
  import Icon from '@letatmedoit/ui/components/icon/Icon.svelte'
  import { Button } from '@letatmedoit/ui/components/ui/button/index.ts'
  import type { Step } from '@letatmedoit/core/tax/types.ts'
  import type { YearSummary } from '@letatmedoit/core/tax/years.ts'
  import { isTauri } from '@tauri-apps/api/core'
  import { toast } from 'svelte-sonner'
  import { donations } from '#lib/donations.svelte.ts'
  import { revealInFinder } from '#lib/platform/openLink.ts'
  import { claimMessage } from '#lib/receipts/claimMessage.ts'
  import { home } from '#lib/storage/home.svelte.ts'
  import CopyButton from './CopyButton.svelte'
  import ExternalLink from './ExternalLink.svelte'

  // The steps on the tax site, each with what it needs: the link, the message or the receipts.
  let { steps, year }: { steps: Step[]; year: YearSummary } = $props()

  const message = $derived(claimMessage(year))

  async function reveal(path: string) {
    try {
      await revealInFinder(home.folder, path)
    } catch (error) {
      toast(`Le fichier n'a pas pu être montré : ${String(error)}`)
    }
  }
</script>

<ol class="border-border border-b">
  {#each steps as { text, needs }, index (text)}
    <li class="border-border flex gap-3.5 border-t py-3.5">
      <span
        aria-hidden="true"
        class="bg-accent text-primary flex size-6.5 shrink-0 items-center justify-center rounded-full text-xs font-semibold"
      >
        {index + 1}
      </span>
      <div class="flex min-w-0 flex-1 flex-col items-start gap-2.5 pt-0.75">
        <p>{text}</p>
        {#if needs === 'site'}
          <ExternalLink url="https://www.impots.gouv.fr/" label="Ouvrir impots.gouv.fr" />
        {:else if needs === 'message'}
          <div class="bg-muted flex w-full flex-wrap items-start justify-between gap-3 rounded-lg px-4.5 py-3.5">
            <pre class="min-w-50 flex-1 font-sans whitespace-pre-wrap">{message}</pre>
            <CopyButton text={message} name="Copier le message" done="Message copié." />
          </div>
        {:else if needs === 'receipts'}
          <ul class="flex w-full flex-col gap-2">
            {#each year.receipts as receipt (receipt.id)}
              {@const path = donations.originals.get(receipt.id)}
              <li class="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <Icon name="document-text-bold-duotone" class="text-primary size-5.25" />
                <span class="min-w-40 flex-1 break-words">
                  {path?.split('/').at(-1) ??
                    `${receipt.organization} : rempli à la main, joignez le reçu papier scanné`}
                </span>
                {#if path && isTauri()}
                  <Button
                    size="row"
                    variant="outline"
                    aria-label={`Montrer le reçu ${receipt.organization} dans le Finder`}
                    onclick={() => reveal(path)}
                  >
                    <Icon name="folder-open-bold-duotone" />Montrer dans le Finder
                  </Button>
                {/if}
              </li>
            {/each}
          </ul>
        {/if}
      </div>
    </li>
  {/each}
</ol>
