<script lang="ts">
  import * as Accordion from '@letatmedoit/ui/components/ui/accordion/index.ts'
  import { formatShortEuros } from '@letatmedoit/core/format/format.ts'
  import { type BoxToFill, toCopy } from '#lib/receipts/boxes.ts'
  import CopyButton from './CopyButton.svelte'
  import ExternalLink from './ExternalLink.svelte'

  // One box of the tax form: what to write in it, where the sum comes from, and why this box.
  let { box, amountCents, schemes, receipts }: BoxToFill = $props()
</script>

<section aria-labelledby={`box-${box}`} class="border-border flex flex-col rounded-lg border px-5 pt-4.5 pb-1">
  <div class="flex justify-between gap-3">
    <h2 id={`box-${box}`} class="font-semibold">{`Case ${box}`}</h2>
    <span class="text-muted-foreground text-xs">{`${String(schemes[0]?.ratePercent ?? 0)} %`}</span>
  </div>
  <div class="mt-1.5 mb-3.5 flex items-center justify-between gap-3">
    <span class="text-[27px] leading-tight font-semibold tabular-nums">{formatShortEuros(amountCents)}</span>
    <CopyButton
      text={toCopy(amountCents)}
      name={`Copier le montant de la case ${box}`}
      done={`${toCopy(amountCents)} copié pour la case ${box}.`}
    />
  </div>
  <ul>
    {#each receipts as receipt (receipt.id)}
      <li class="border-border flex justify-between gap-3 border-t py-2">
        <span class="min-w-0 break-words">{receipt.organization}</span>
        <span class="shrink-0 tabular-nums">{formatShortEuros(receipt.amountCents)}</span>
      </li>
    {/each}
  </ul>
  <Accordion.Root type="single" class="border-border border-t">
    <Accordion.Item value="why" class="border-0">
      <Accordion.Trigger class="py-2.5 font-normal">Pourquoi cette case ?</Accordion.Trigger>
      <Accordion.Content class="flex flex-col items-start gap-2.5">
        {#each schemes as scheme (scheme)}
          <p>{scheme.explanation}</p>
          <ExternalLink url={scheme.source.url} label="Lire la source officielle" />
        {/each}
      </Accordion.Content>
    </Accordion.Item>
  </Accordion.Root>
</section>
