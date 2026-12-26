<script lang="ts">
  import Icon from '@letatmedoit/ui/components/icon/Icon.svelte'
  import { Button } from '@letatmedoit/ui/components/ui/button/index.ts'
  import { formatEuros } from '@letatmedoit/core/format/format.ts'
  import { RULES } from '@letatmedoit/core/tax/rules/index.ts'
  import { isOwing } from '@letatmedoit/core/tax/years.ts'
  import { resolve } from '$app/paths'
  import ShareBar from '#lib/components/ShareBar.svelte'
  import TodoList from '#lib/components/TodoList.svelte'
  import YearChart from '#lib/components/YearChart.svelte'
  import { donations } from '#lib/donations.svelte.ts'
  import { ADD } from '#lib/navigation.ts'
  import { totalsOf } from '#lib/receipts/overview.ts'

  const { years, drafts, unreadable, failure, loaded } = $derived(donations)
  const totals = $derived(totalsOf(years))
  const owing = $derived(years.some(isOwing))
  const allDeclared = $derived(!owing && years.some(({ status }) => status === 'declared'))
  const empty = $derived(loaded && !failure && years.length === 0 && unreadable === 0)
  const limit = RULES.at(-1)?.general.incomeLimitPercent ?? 0

  const panel = $derived.by(() => {
    const rest = drafts.length > 0 ? 'Il reste des reçus à vérifier.' : undefined
    if (owing) return { label: "L'État vous doit", cents: totals.owedCents, after: 'Il ne vous le rappellera pas.' }
    if (allDeclared)
      return {
        label: "Tout est déclaré. L'État prend en charge",
        cents: totals.stateCents,
        after: rest ?? "Rien à faire pour l'instant.",
      }
    return { label: "L'État vous doit", cents: 0, after: rest ?? "Rien à réclamer pour l'instant." }
  })
</script>

<svelte:head>
  <title>Vue d'ensemble</title>
</svelte:head>

{#if empty}
  <div class="m-auto w-full max-w-190 p-7">
    <div class="bg-panel flex flex-col items-start gap-4 rounded-lg px-7.5 py-8">
      <h1 class="font-display text-[35px] leading-tight">Combien l'État vous doit-il ?</h1>
      {#if drafts.length > 0}
        <p>Vérifiez les reçus déjà lus pour le savoir.</p>
        <Button size="control" href={resolve('/check')}>Vérifier les reçus</Button>
      {:else}
        <p>Ajoutez vos reçus de dons pour le savoir.</p>
        <Button size="control" href={resolve(ADD.path)}><Icon name="add-circle-bold" />{ADD.label}</Button>
      {/if}
    </div>
  </div>
{:else}
  <header data-tauri-drag-region class="flex min-h-13 shrink-0 flex-wrap items-center gap-1.5 pr-4 pl-7 max-sm:pl-4">
    <h1 class="flex-1 text-[15px] font-semibold">Vue d'ensemble</h1>
    <Button size="control" href={resolve(ADD.path)}><Icon name="add-circle-bold" />{ADD.label}</Button>
  </header>
  <div class="flex flex-1 flex-col gap-6 px-7 pt-2 pb-6 max-sm:px-4">
    {#if failure}
      <p class="text-destructive" role="alert">{failure}</p>
    {/if}
    {#if unreadable > 0}
      <p role="status">
        {unreadable > 1
          ? `${String(unreadable)} reçus n'ont pas pu être lus. Les fichiers sont gardés tels quels.`
          : "Un reçu n'a pas pu être lu. Le fichier est gardé tel quel."}
      </p>
    {/if}
    {#if years.length > 0}
      <section class="bg-panel @container rounded-lg px-6.5 py-6">
        <h2 class="font-normal">
          {panel.label}
          <!-- Shrinks with the panel, so that a large amount is never cut. -->
          <span class="font-display block text-[clamp(28px,14cqw,65px)] leading-[1.15]">
            {formatEuros(panel.cents)}
          </span>
        </h2>
        <p class="mt-1.5 text-[17px]">{panel.after}</p>
        {#if totals.statePercent !== undefined}
          <div class="mt-5">
            <ShareBar
              statePercent={totals.statePercent}
              stateText={`${String(totals.statePercent)} % de vos dons`}
              yourText={`${String(100 - totals.statePercent)} %`}
              sentence={`L'État prend en charge ${String(totals.statePercent)} % de vos dons.`}
            />
          </div>
        {/if}
      </section>
      <TodoList {years} />
      <YearChart {years} />
      <p class="text-muted-foreground mt-auto text-xs">
        {`Ces sommes baissent votre impôt, sans dépasser ce que vous payez. Vos dons comptent jusqu'à ${String(limit)} % de votre revenu imposable, que l'appli ne connaît pas.`}
      </p>
    {/if}
  </div>
{/if}
