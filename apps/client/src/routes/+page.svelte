<script lang="ts">
  import { Button } from '@letatmedoit/ui/components/ui/button/index.ts'
  import * as Card from '@letatmedoit/ui/components/ui/card/index.ts'
  import * as Empty from '@letatmedoit/ui/components/ui/empty/index.ts'
  import * as Item from '@letatmedoit/ui/components/ui/item/index.ts'
  import { formatDate, formatEuros } from '@letatmedoit/core/format/format.ts'
  import { RULES } from '@letatmedoit/core/tax/rules/index.ts'
  import { isOwing, owedCents, type YearSummary } from '@letatmedoit/core/tax/years.ts'
  import { resolve } from '$app/paths'
  import { loadDonations } from '#lib/receipts/load.ts'
  import { yearText } from '#lib/receipts/yearText.ts'
  import type { StoredReceipt } from '#lib/storage/receiptStore.ts'

  let loaded = $state(false)
  let years: YearSummary[] = $state([])
  let drafts: StoredReceipt[] = $state([])
  let unreadable = $state(0)
  let failure = $state('')

  $effect(() => {
    void (async () => {
      try {
        ;({ years, drafts, unreadable } = await loadDonations())
      } catch (error) {
        failure = `Tes reçus n'ont pas pu être lus : ${String(error)}`
      } finally {
        loaded = true
      }
    })()
  })

  const owing = $derived(years.filter(isOwing))
  const empty = $derived(loaded && !failure && years.length === 0 && drafts.length === 0 && unreadable === 0)
  // The example uses the general rate of the latest rules, never a figure written by hand.
  const rate = RULES.at(-1)?.general.ratePercent ?? 0
  const limit = RULES.at(-1)?.general.incomeLimitPercent ?? 0
  const amountOf = (year: YearSummary) => (year.result ? formatEuros(year.result.reductionCents) : '')
</script>

<svelte:head>
  <title>Mes dons</title>
</svelte:head>

<div class="flex flex-col gap-8">
  <h1 class="text-[32px] font-semibold">Mes dons</h1>
  {#if failure}
    <p class="text-destructive" role="alert">{failure}</p>
  {/if}
  {#if unreadable > 0}
    <p role="status">
      {`${String(unreadable)} reçu${unreadable > 1 ? 's' : ''} n'${unreadable > 1 ? 'ont' : 'a'} pas pu être lu${unreadable > 1 ? 's' : ''}. Les fichiers sont gardés tels quels.`}
    </p>
  {/if}

  {#if empty}
    <Empty.Root class="max-sm:p-4">
      <Empty.Header>
        <Empty.Title class="text-[21px]">Tes dons font baisser tes impôts.</Empty.Title>
        <Empty.Description>
          {`Par exemple, un don de 100 € à une association peut baisser ton impôt de ${formatEuros(100 * rate)}.`}
        </Empty.Description>
      </Empty.Header>
      <Empty.Content>
        <Button size="lg" href={resolve('/add')}>Ajoute ton premier reçu</Button>
        <ul class="text-muted-foreground flex flex-col gap-1">
          <li>Je lis ton reçu sur ton appareil, rien n'est envoyé.</li>
          <li>Je te dis quoi écrire dans ta déclaration, et dans quelle case.</li>
          <li>Pas besoin de compte.</li>
        </ul>
      </Empty.Content>
    </Empty.Root>
  {/if}

  {#if years.length > 0}
    <Card.Root>
      <Card.Header>
        <Card.Title>
          <h2 class="@container text-[21px] font-medium">
            <!-- Shrinks with the card, so that a large amount is never cut. -->
            L'État te doit
            <span class="block text-[clamp(28px,15cqw,62px)] leading-tight font-semibold">
              {formatEuros(owedCents(years))}
            </span>
          </h2>
        </Card.Title>
      </Card.Header>
      <Card.Content class="flex flex-col gap-4">
        {#if owing.length > 0}
          <ul class="flex flex-col gap-2">
            {#each owing as year (year.taxYear)}
              <li class="flex flex-wrap justify-between gap-x-4">
                <span>{`Dons ${String(year.taxYear)} : ${yearText(year).long}`}</span>
                <span class="font-medium">{amountOf(year)}</span>
              </li>
            {/each}
          </ul>
        {/if}
        <div>
          <Button size="lg" href={resolve('/declare')}>Voir quoi faire</Button>
        </div>
      </Card.Content>
    </Card.Root>
    <p class="text-muted-foreground">
      {`Cette somme baisse l'impôt que tu paies. Si tu n'en paies pas, elle n'est pas remboursée. Elle est comptée jusqu'à ${String(limit)} % de ton revenu imposable, que l'appli ne connaît pas : pour de très gros dons, elle peut être plus basse.`}
    </p>
  {/if}

  {#if drafts.length > 0}
    <section class="flex flex-col gap-3" aria-labelledby="to-check">
      <h2 id="to-check" class="text-[21px] font-semibold">À vérifier</h2>
      <Item.Group>
        {#each drafts as draft (draft.id)}
          <div role="listitem">
            <Item.Root variant="outline">
              {#snippet child({ props })}
                <a href={resolve('/check/[id]', { id: draft.id })} {...props}>
                  <Item.Content>
                    <Item.Title>{draft.fields.organization ?? 'Reçu sans nom'}</Item.Title>
                    <Item.Description>
                      {draft.fields.date ? `${formatDate(draft.fields.date)}, à vérifier` : 'À vérifier'}
                    </Item.Description>
                  </Item.Content>
                  {#if draft.fields.amountCents !== undefined}
                    <Item.Actions>{formatEuros(draft.fields.amountCents)}</Item.Actions>
                  {/if}
                </a>
              {/snippet}
            </Item.Root>
          </div>
        {/each}
      </Item.Group>
    </section>
  {/if}

  {#each years as year (year.taxYear)}
    <section class="flex flex-col gap-3" aria-labelledby={`year-${String(year.taxYear)}`}>
      <h2 id={`year-${String(year.taxYear)}`} class="text-[21px] font-semibold">{`Dons ${String(year.taxYear)}`}</h2>
      <p>{yearText(year).long}</p>
      <Item.Group>
        {#each year.receipts as receipt (receipt.id)}
          <div role="listitem">
            <Item.Root variant="outline">
              {#snippet child({ props })}
                <a href={resolve('/check/[id]', { id: receipt.id })} {...props}>
                  <Item.Content>
                    <Item.Title>{receipt.organization}</Item.Title>
                    <Item.Description>
                      {`${formatDate(receipt.date)}, ${yearText(year).short.toLocaleLowerCase('fr-FR')}${receipt.kindToConfirm ? ', type à confirmer' : ''}`}
                    </Item.Description>
                  </Item.Content>
                  <Item.Actions>{formatEuros(receipt.amountCents)}</Item.Actions>
                </a>
              {/snippet}
            </Item.Root>
          </div>
        {/each}
      </Item.Group>
    </section>
  {/each}
</div>
