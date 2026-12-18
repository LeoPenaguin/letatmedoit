<script lang="ts">
  import { Button } from '#lib/components/ui/button/index.ts'
  import { downloadFile } from '#lib/download.ts'
  import { receiptsArchive } from '#lib/export/archive.ts'
  import { formatDate, formatEuros, today } from '#lib/format.ts'
  import { recapByYear } from '#lib/receipts/recap.ts'
  import type { PageProps } from './$types'

  let { data }: PageProps = $props()
  const recaps = $derived(recapByYear(data.receipts, data.declaredYears, today()))

  function downloadArchive() {
    downloadFile('recus-letatmedoit.zip', 'application/zip', receiptsArchive(data.receipts))
  }
</script>

<svelte:head>
  <title>Exporter tes reçus · L'État me doit</title>
</svelte:head>

<h1 class="text-5xl sm:text-6xl print:hidden">Exporter tes reçus</h1>
{#if recaps.length === 0}
  <p class="mt-4">Tu n'as encore aucun reçu à exporter.</p>
{:else}
  <div class="mt-4 grid gap-3 print:hidden">
    <p class="text-muted-foreground">
      Utile en cas de contrôle, ou pour garder une copie ailleurs. Tout est préparé sur ton appareil.
    </p>
    <Button onclick={downloadArchive}>Télécharger mes reçus (.zip)</Button>
    <Button variant="outline" onclick={() => window.print()}>Imprimer le récap ou l'enregistrer en PDF</Button>
  </div>
  <section class="mt-10 grid gap-8" aria-labelledby="recap-title">
    <h2 id="recap-title" class="text-xl">{`Récap de tes dons au ${formatDate(today())}`}</h2>
    {#each recaps as recap (recap.taxYear)}
      <article class="grid gap-2 break-inside-avoid">
        <h3 class="text-lg">{`Dons ${String(recap.taxYear)}`}</h3>
        <p>{`${formatEuros(recap.totalCents)} donnés. ${recap.message}`}</p>
        {#if recap.result}
          <p>{`Réduction estimée : ${formatEuros(recap.result.reductionCents)}`}</p>
          <ul>
            {#each recap.result.boxes as { box, amountCents } (box)}
              <li>{`Case ${box} : ${formatEuros(amountCents)}`}</li>
            {/each}
          </ul>
        {/if}
        <table class="mt-2 w-full text-left text-sm">
          <thead class="font-mono text-xs uppercase">
            <tr class="border-b-2 border-foreground">
              <th scope="col" class="py-1 pr-2">Date</th>
              <th scope="col" class="py-1 pr-2">Organisme</th>
              <th scope="col" class="py-1 text-right">Montant</th>
            </tr>
          </thead>
          <tbody>
            {#each recap.receipts as receipt (receipt.id)}
              <tr class="border-b-2 border-foreground">
                <td class="py-1 pr-2 font-mono">{formatDate(receipt.date)}</td>
                <td class="py-1 pr-2">{receipt.organization}</td>
                <td class="py-1 text-right font-mono">{formatEuros(receipt.amountCents)}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </article>
    {/each}
  </section>
{/if}
