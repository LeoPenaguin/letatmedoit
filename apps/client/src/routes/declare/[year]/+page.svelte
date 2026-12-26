<script lang="ts">
  import Icon from '@letatmedoit/ui/components/icon/Icon.svelte'
  import { Button } from '@letatmedoit/ui/components/ui/button/index.ts'
  import { formatDate, formatEuros, formatShortEuros, today } from '@letatmedoit/core/format/format.ts'
  import { resolve } from '$app/paths'
  import { page } from '$app/state'
  import BoxCard from '#lib/components/BoxCard.svelte'
  import Declared from '#lib/components/Declared.svelte'
  import DeclaredActions from '#lib/components/DeclaredActions.svelte'
  import ExternalLink from '#lib/components/ExternalLink.svelte'
  import RemindButton from '#lib/components/RemindButton.svelte'
  import Steps from '#lib/components/Steps.svelte'
  import { donations, refresh } from '#lib/donations.svelte.ts'
  import { boxesToFill, provisionalSources } from '#lib/receipts/boxes.ts'
  import { todosOf } from '#lib/receipts/overview.ts'
  import { yearText } from '#lib/receipts/yearText.ts'

  const wanted = $derived(String(page.params.year))
  const year = $derived(donations.years.find(({ taxYear }) => String(taxYear) === wanted))
  const declaration = $derived(donations.declarations.get(Number(wanted)))
  const todo = $derived(year && todosOf([year], today())[0])
  const title = $derived(todo?.title ?? `Dons ${wanted}`)
  const claiming = $derived(year?.status === 'claimable' && year.result !== undefined)

  const about = $derived.by(() => {
    if (!year) return ''
    if (declaration) return `Déclaré le ${formatDate(declaration.declaredOn)}.`
    if (todo?.ready) return todo.when
    if (!todo) return yearText(year).long
    const given = year.receipts.reduce((total, { amountCents }) => total + amountCents, 0)
    const count = year.receipts.length
    return `${String(count)} don${count > 1 ? 's' : ''}, ${formatShortEuros(given)} donnés`
  })
  // The way depends on the date: reopen the declaration, correct it online over the summer, or claim.
  const steps = $derived.by(() => {
    if (!year?.rules || !todo || !year.result?.boxes.length) return []
    if (claiming) return year.rules.guide.claim
    return year.status === 'correctOnline' ? year.rules.guide.correctOnline : year.rules.guide.declare
  })
  const boxes = $derived(year && todo && !claiming ? boxesToFill(year) : [])
  // Several rules can rest on the same page of the official site: it is said once.
  const provisional = $derived([
    ...new Set(
      (year && todo ? provisionalSources(year) : []).map(
        ({ note, checkedOn }) => `Règles provisoires, relues le ${formatDate(checkedOn)}. ${note ?? ''}`,
      ),
    ),
  ])
  const uncomputed = $derived(year?.result?.uncomputed.length ?? 0)
</script>

<svelte:head>
  <title>{title}</title>
</svelte:head>

<header data-tauri-drag-region class="flex h-13 shrink-0 items-center justify-end pr-4">
  <Button variant="ghost" size="icon-sm" href={resolve('/')} aria-label="Fermer" title="Fermer">
    <Icon name="close-circle-bold" class="text-primary size-5.25" />
  </Button>
</header>

<div class="@container flex flex-col gap-6 px-7 pt-2 pb-6 max-sm:px-4">
  <section class="bg-panel flex flex-wrap items-center justify-between gap-x-5 gap-y-2 rounded-lg px-6.5 py-5">
    <div class="min-w-50 flex-1">
      <h1 class="text-[21px] leading-tight font-semibold">{title}</h1>
      {#if year}
        <p class="mt-1">{about}</p>
      {/if}
    </div>
    {#if year?.result && year.status !== 'tooLate'}
      <p class="font-display text-[39px] leading-tight">
        {formatEuros(declaration?.reductionCents ?? year.result.reductionCents)}
      </p>
    {/if}
  </section>

  {#if donations.failure}
    <p class="text-destructive" role="alert">{donations.failure}</p>
  {:else if donations.loaded && !year}
    <p>Aucun don cette année-là.</p>
  {:else if year}
    {#if todo && (!todo.ready || provisional.length > 0)}
      <div
        role="note"
        class="bg-attention-back text-attention flex flex-wrap items-center gap-x-3.5 gap-y-2.5 rounded-lg px-4.5 py-3.5"
      >
        <Icon name="clock-circle-bold-duotone" class="size-5.25" />
        <div class="min-w-50 flex-1">
          <p>
            {todo.ready ? '' : `La déclaration ouvre ${todo.when.replace('Au', 'au')}. `}{provisional.length > 0
              ? 'Les cases peuvent encore changer.'
              : ''}
          </p>
          {#each provisional as text (text)}
            <p class="text-xs">{text}</p>
          {/each}
        </div>
        <RemindButton years={[year]} name={`dons-${wanted}`} label="Me rappeler la date" />
      </div>
    {/if}
    {#if declaration}
      <Declared {declaration} {year} />
    {/if}
    {#if boxes.length > 0}
      <div class="grid items-start gap-3.5 @xl:grid-cols-2">
        {#each boxes as box (box.box)}<BoxCard {...box} />{/each}
      </div>
    {/if}
    {#if uncomputed > 0}
      <p role="note">
        {`${String(uncomputed)} don${uncomputed > 1 ? 's' : ''} de cette année pas encore compté${uncomputed > 1 ? 's' : ''} : aucune règle ne couvre ${uncomputed > 1 ? 'leur type à leur date' : 'son type à sa date'}. ${uncomputed > 1 ? 'Leurs reçus sont gardés' : 'Son reçu est gardé'}.`}
      </p>
    {/if}
    {#if steps.length > 0}
      <section aria-labelledby="steps">
        <h2 id="steps" class={claiming ? 'sr-only' : 'mb-2.5 font-semibold'}>
          {todo?.ready ? 'Les étapes' : 'Le moment venu'}
        </h2>
        <Steps {steps} {year} />
      </section>
    {/if}
    <div class="flex flex-wrap items-center gap-x-3.5 gap-y-2.5 empty:hidden">
      <DeclaredActions {year} {declaration} onchange={refresh} />
      {#if claiming}
        <p class="text-muted-foreground text-xs">Gardez aussi vos reçus, les impôts peuvent les demander.</p>
      {/if}
      {#if todo?.ready && provisional.length === 0}
        <RemindButton years={[year]} name={`dons-${wanted}`} label="Me rappeler la date" />
      {/if}
    </div>
    {#if year.rules && todo && !claiming}
      <section aria-labelledby="proofs" class="flex flex-col items-start gap-2.5">
        <h2 id="proofs" class="font-semibold">Ce qu'il faut garder</h2>
        <p>{year.rules.guide.proofs}</p>
        <ExternalLink url={year.rules.guide.source.url} label="Lire la source officielle" />
      </section>
    {/if}
  {/if}
</div>
