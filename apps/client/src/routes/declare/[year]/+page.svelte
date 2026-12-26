<script lang="ts">
  import * as Accordion from '@letatmedoit/ui/components/ui/accordion/index.ts'
  import { Button } from '@letatmedoit/ui/components/ui/button/index.ts'
  import * as Item from '@letatmedoit/ui/components/ui/item/index.ts'
  import { formatDate, formatEuros } from '@letatmedoit/core/format/format.ts'
  import { type Declaration, declarationGap } from '@letatmedoit/core/tax/declaration.ts'
  import type { YearSummary } from '@letatmedoit/core/tax/years.ts'
  import { toast } from 'svelte-sonner'
  import { resolve } from '$app/paths'
  import { page } from '$app/state'
  import DeclaredActions from '#lib/components/DeclaredActions.svelte'
  import { isTauri } from '@tauri-apps/api/core'
  import { openLink, revealInFinder } from '#lib/platform/openLink.ts'
  import { claimMessage } from '#lib/receipts/claimMessage.ts'
  import { boxesToFill, provisionalSources, toCopy } from '#lib/receipts/boxes.ts'
  import { loadDonations } from '#lib/receipts/load.ts'
  import { yearText } from '#lib/receipts/yearText.ts'
  import { home } from '#lib/storage/home.svelte.ts'

  let year: YearSummary | undefined = $state()
  let declaration: Declaration | undefined = $state()
  let originals = $state(new Map<string, string>())
  let loaded = $state(false)
  let failure = $state('')

  function load() {
    const taxYear = Number(page.params.year)
    loadDonations()
      .then((donations) => {
        year = donations.years.find((summary) => summary.taxYear === taxYear)
        declaration = donations.declarations.get(taxYear)
        ;({ originals } = donations)
      })
      .catch((error: unknown) => {
        failure = `Tes reçus n'ont pas pu être lus : ${String(error)}`
      })
      .finally(() => {
        loaded = true
      })
  }

  $effect(load)

  const title = $derived(`Déclarer mes dons ${String(page.params.year)}`)
  // The way depends on the date: reopen the declaration, correct it online over the summer, or claim.
  const steps = $derived.by(() => {
    if (!year?.rules) return []
    if (year.status === 'claimable') return year.rules.guide.claim
    return year.status === 'correctOnline' ? year.rules.guide.correctOnline : year.rules.guide.declare
  })
  const claiming = $derived(!declaration && year?.status === 'claimable' && year.result !== undefined)
  const message = $derived(year && claiming ? claimMessage(year) : '')
  const boxes = $derived(year ? boxesToFill(year) : [])
  const gap = $derived(year && declaration ? declarationGap(declaration, year) : [])
  const provisional = $derived(year ? provisionalSources(year) : [])

  async function copyMessage() {
    try {
      await navigator.clipboard.writeText(message)
      toast('Message copié.')
    } catch {
      toast("Je n'ai pas pu copier. Sélectionne le message et copie-le à la main.")
    }
  }

  async function reveal(path: string) {
    try {
      await revealInFinder(home.folder, path)
    } catch (error) {
      toast(`Je n'ai pas pu montrer le fichier : ${String(error)}`)
    }
  }

  async function copy(box: string, amountCents: number) {
    try {
      await navigator.clipboard.writeText(toCopy(amountCents))
      toast(`${toCopy(amountCents)} copié pour la case ${box}.`)
    } catch {
      toast("Je n'ai pas pu copier. Recopie le montant à la main.")
    }
  }
</script>

<svelte:head>
  <title>{title}</title>
</svelte:head>

<div class="flex flex-col gap-6">
  <h1 class="text-[32px] font-semibold">{title}</h1>
  {#if failure}
    <p class="text-destructive" role="alert">{failure}</p>
  {:else if loaded && !year}
    <p>Aucun don cette année-là. <a class="underline" href={resolve('/declare')}>Retour aux années</a></p>
  {:else if year}
    <p>{yearText(year).long}</p>
    {#each provisional as source (source)}
      <p role="note" class="bg-card rounded-lg p-4">
        {`Ces règles sont provisoires, vérifiées le ${formatDate(source.checkedOn)}.${source.note ? ` ${source.note}` : ''} Je mettrai l'appli à jour dès que la source officielle paraîtra.`}
      </p>
    {/each}

    {#if declaration}
      <section class="flex flex-col gap-3" aria-labelledby="declared">
        <h2 id="declared" class="text-[21px] font-semibold">
          {`Ce que tu as déclaré le ${formatDate(declaration.declaredOn)}`}
        </h2>
        <ul class="flex flex-col gap-1">
          {#each declaration.boxes as { box, amountCents } (box)}
            <li>{`Case ${box} : ${formatEuros(amountCents)}`}</li>
          {/each}
        </ul>
        {#if gap.length > 0}
          <div role="note" class="bg-card flex flex-col gap-2 rounded-lg p-4">
            <p class="font-medium">Le calcul a changé depuis ta déclaration.</p>
            <ul>
              {#each gap as { box, declaredCents, nowCents } (box)}
                <li>
                  {`Case ${box} : tu as déclaré ${formatEuros(declaredCents)}, le bon montant est ${formatEuros(nowCents)}.`}
                </li>
              {/each}
            </ul>
            <p>Pour corriger, choisis « Finalement, pas encore déclaré » : je te redonne les étapes.</p>
          </div>
        {/if}
      </section>
    {/if}

    {#if !declaration && steps.length > 0}
      <section class="flex flex-col gap-3" aria-labelledby="steps">
        <h2 id="steps" class="text-[21px] font-semibold">Les étapes</h2>
        <ol class="flex list-decimal flex-col gap-2 pl-6">
          {#each steps as step (step)}
            <li>{step}</li>
          {/each}
        </ol>
      </section>
    {/if}

    {#if !declaration && boxes.length > 0}
      <section class="flex flex-col gap-3" aria-labelledby="boxes">
        <h2 id="boxes" class="text-[21px] font-semibold">Écris ce montant dans cette case</h2>
        <Item.Group>
          {#each boxes as { box, amountCents, schemes } (box)}
            <Item.Root variant="outline" role="listitem">
              <Item.Content>
                <Item.Title>{`Case ${box} : ${formatEuros(amountCents)}`}</Item.Title>
                <Accordion.Root type="single">
                  <Accordion.Item value="why">
                    <Accordion.Trigger>Pourquoi ?</Accordion.Trigger>
                    <Accordion.Content class="flex flex-col gap-2">
                      {#each schemes as scheme (scheme)}
                        <p>{scheme.explanation}</p>
                        <div>
                          <Button variant="link" class="px-0" onclick={() => void openLink(scheme.source.url)}>
                            Lire la source officielle
                          </Button>
                        </div>
                      {/each}
                    </Accordion.Content>
                  </Accordion.Item>
                </Accordion.Root>
              </Item.Content>
              <Item.Actions>
                <Button
                  variant="outline"
                  aria-label={`Copier le montant de la case ${box}`}
                  onclick={() => copy(box, amountCents)}
                >
                  Copier
                </Button>
              </Item.Actions>
            </Item.Root>
          {/each}
        </Item.Group>
      </section>
    {/if}

    {#if claiming && year}
      <section class="flex flex-col gap-3" aria-labelledby="message">
        <h2 id="message" class="text-[21px] font-semibold">Le message à envoyer</h2>
        <pre class="bg-card rounded-lg p-4 font-sans whitespace-pre-wrap">{message}</pre>
        <div>
          <Button size="lg" onclick={copyMessage}>Copier le message</Button>
        </div>
      </section>
      <section class="flex flex-col gap-3" aria-labelledby="attach">
        <h2 id="attach" class="text-[21px] font-semibold">Les reçus à joindre</h2>
        <Item.Group>
          {#each year.receipts as receipt (receipt.id)}
            <Item.Root variant="outline" role="listitem">
              <Item.Content>
                <Item.Title>{receipt.organization}</Item.Title>
                <Item.Description>
                  {`${formatDate(receipt.date)}, ${formatEuros(receipt.amountCents)}${originals.has(receipt.id) ? '' : ', saisi à la main : joins le reçu papier scanné'}`}
                </Item.Description>
              </Item.Content>
              {#if isTauri() && originals.get(receipt.id)}
                <Item.Actions>
                  <Button
                    variant="outline"
                    aria-label={`Montrer le reçu ${receipt.organization} dans le Finder`}
                    onclick={() => reveal(originals.get(receipt.id) ?? '')}
                  >
                    Montrer dans le Finder
                  </Button>
                </Item.Actions>
              {/if}
            </Item.Root>
          {/each}
        </Item.Group>
      </section>
    {/if}

    {#if year.result && year.result.uncomputed.length > 0}
      <p role="note">
        {`Je ne sais pas encore compter ${String(year.result.uncomputed.length)} don${year.result.uncomputed.length > 1 ? 's' : ''} de cette année : aucune règle ne couvre leur type à leur date. Leurs reçus sont gardés.`}
      </p>
    {/if}

    <div class="flex flex-wrap gap-3">
      <DeclaredActions {year} {declaration} onchange={load} />
    </div>

    {#if year.rules}
      <section class="flex flex-col gap-3" aria-labelledby="proofs">
        <h2 id="proofs" class="text-[21px] font-semibold">Ce qu'il faut garder</h2>
        <p>{year.rules.guide.proofs}</p>
        <div>
          <Button variant="link" class="px-0" onclick={() => year?.rules && void openLink(year.rules.guide.source.url)}>
            Lire la source officielle
          </Button>
        </div>
      </section>
    {/if}
  {/if}
</div>
