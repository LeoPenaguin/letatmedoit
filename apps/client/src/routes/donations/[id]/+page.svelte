<script lang="ts">
  import Icon from '@letatmedoit/ui/components/icon/Icon.svelte'
  import { Button } from '@letatmedoit/ui/components/ui/button/index.ts'
  import * as DropdownMenu from '@letatmedoit/ui/components/ui/dropdown-menu/index.ts'
  import { formatDate, formatEuros, formatShortEuros, today } from '@letatmedoit/core/format/format.ts'
  import { toast } from 'svelte-sonner'
  import { goto } from '$app/navigation'
  import { resolve } from '$app/paths'
  import { page } from '$app/state'
  import NextStep from '#lib/components/NextStep.svelte'
  import ReceiptFile from '#lib/components/ReceiptFile.svelte'
  import ShareBar from '#lib/components/ShareBar.svelte'
  import StateBadge from '#lib/components/StateBadge.svelte'
  import { donations } from '#lib/donations.svelte.ts'
  import { detailsOf, donationsOf, initialsOf, yearState } from '#lib/receipts/overview.ts'
  import { throwAway } from '#lib/receipts/throwAway.ts'
  import { receiptStore } from '#lib/storage/index.ts'

  const id = $derived(page.params.id ?? '')
  const year = $derived(donations.years.find(({ receipts }) => receipts.some((receipt) => receipt.id === id)))
  const inYear = $derived(year && donationsOf(year))
  const donation = $derived(inYear?.donations.find(({ receipt }) => receipt.id === id))
  const progress = $derived(year && yearState(year, today()))
  const tone = $derived.by(() => {
    if (progress?.urgent) return 'attention'
    return year?.status === 'declared' ? 'success' : 'neutral'
  })
  const label = $derived(year?.status === 'tooLate' ? 'Délai dépassé. Vous auriez récupéré' : 'Vous récupérez')

  let file: { bytes: Uint8Array; extension: string } | undefined = $state()
  let failure = $state('')

  $effect(() => {
    const wanted = id
    file = undefined
    failure = ''
    void (async () => {
      try {
        const stored = (await receiptStore.list('receipts')).receipts.find((receipt) => receipt.id === wanted)
        const bytes = stored && (await receiptStore.original('receipts', stored))
        if (wanted !== id) return
        if (bytes && stored.originalExtension) file = { bytes, extension: stored.originalExtension }
        else if (stored?.originalExtension) failure = "Le fichier de ce reçu n'est plus dans votre dossier."
      } catch (error) {
        failure = `Le reçu n'a pas pu être ouvert : ${String(error)}`
      }
    })()
  })

  async function remove() {
    try {
      await throwAway(id, 'receipts')
      await goto(resolve('/donations'))
    } catch (error) {
      toast(`Le reçu n'a pas pu être supprimé : ${String(error)}`)
    }
  }
</script>

<svelte:head>
  <title>{donation?.receipt.organization ?? 'Don introuvable'}</title>
</svelte:head>

<header data-tauri-drag-region class="flex h-13 shrink-0 items-center gap-1.5 pr-4 pl-7 max-sm:pl-4">
  <Button variant="ghost" size="control" href={resolve('/donations')} class="-ml-3 lg:hidden">
    <Icon name="alt-arrow-left-linear" />Tous les dons
  </Button>
  <span class="flex-1"></span>
  {#if donation}
    <Button variant="outline" size="control" href={resolve('/check/[id]', { id })}>
      <Icon name="pen-bold-duotone" />Modifier
    </Button>
    <DropdownMenu.Root>
      <DropdownMenu.Trigger>
        {#snippet child({ props })}
          <Button {...props} variant="ghost" size="icon-sm" aria-label="Autres actions" title="Autres actions">
            <Icon name="menu-dots-bold-duotone" class="text-primary size-5.25" />
          </Button>
        {/snippet}
      </DropdownMenu.Trigger>
      <DropdownMenu.Content align="end" class="w-auto">
        <DropdownMenu.Item variant="destructive" onSelect={remove}>
          <Icon name="trash-bin-minimalistic-bold-duotone" />Mettre à la corbeille
        </DropdownMenu.Item>
      </DropdownMenu.Content>
    </DropdownMenu.Root>
  {/if}
</header>

<div class="@container flex flex-1 flex-col gap-6 px-7 pt-2 pb-6 max-sm:px-4">
  {#if donation && year && progress}
    {@const { receipt, backCents } = donation}
    <div class="flex flex-wrap items-center gap-3.5">
      <span
        aria-hidden="true"
        class="bg-secondary text-secondary-foreground flex size-11 shrink-0 items-center justify-center rounded-md text-[16px] font-semibold"
      >
        {initialsOf(receipt)}
      </span>
      <div class="min-w-40 flex-1">
        <h1 class="text-[21px] leading-tight font-semibold tracking-tight break-words">{receipt.organization}</h1>
        <p class="text-muted-foreground">{formatDate(receipt.date)}</p>
      </div>
      <StateBadge {tone} text={progress.text} />
    </div>

    <section class="bg-panel @container rounded-lg px-6.5 py-6">
      {#if backCents === undefined}
        <p>Ce don n'est pas encore calculé : aucune règle ne couvre son type à sa date. Son reçu est gardé.</p>
      {:else}
        <p>{label}</p>
        <p class="font-display text-[clamp(28px,12cqw,43px)] leading-[1.15]">{formatEuros(backCents)}</p>
        {#if year.status !== 'tooLate'}
          <p class="mt-1.5">
            {`Au bout du compte, ce don vous coûte ${formatShortEuros(receipt.amountCents - backCents)}.`}
          </p>
          <div class="mt-5">
            <ShareBar
              statePercent={(100 * backCents) / receipt.amountCents}
              stateText={formatEuros(backCents)}
              yourText={formatEuros(receipt.amountCents - backCents)}
              sentence={`Sur ${formatEuros(receipt.amountCents)}, l'État prend en charge ${formatEuros(backCents)}.`}
            />
          </div>
          {#if inYear?.otherTotalCents !== undefined}
            <p class="mt-3 text-xs">
              {`Le total des dons ${String(year.taxYear)} est de ${formatEuros(inYear.otherTotalCents)} : l'arrondi et les plafonds comptent sur l'année.`}
            </p>
          {/if}
        {/if}
      {/if}
    </section>

    <div class="grid gap-7 @xl:grid-cols-2">
      <div class="flex min-w-0 flex-col gap-5.5">
        <NextStep {year} />
        <section aria-labelledby="details">
          <h2 id="details" class="mb-2.5 font-semibold">Détails</h2>
          <dl>
            {#each detailsOf(receipt, year) as { name, value } (name)}
              <div class="border-border flex justify-between gap-4 border-t py-2.5">
                <dt class="text-muted-foreground shrink-0">{name}</dt>
                <dd class="min-w-0 text-right break-words">{value}</dd>
              </div>
            {/each}
          </dl>
        </section>
      </div>
      <div class="min-w-0">
        {#if file}
          <ReceiptFile bytes={file.bytes} extension={file.extension} path={donations.originals.get(id)} />
        {:else if failure}
          <p role="alert" class="text-destructive">{failure}</p>
        {/if}
      </div>
    </div>
  {:else if donations.failure}
    <h1 class="text-[21px] font-semibold">Don introuvable</h1>
    <p class="text-destructive" role="alert">{donations.failure}</p>
  {:else if donations.loaded}
    <h1 class="text-[21px] font-semibold">Don introuvable</h1>
    <p>Ce don n'est plus dans la liste. S'il a été supprimé, il attend dans la corbeille, dans les réglages.</p>
  {/if}
</div>
