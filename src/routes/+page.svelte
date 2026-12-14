<script lang="ts">
  import { onMount } from 'svelte'
  import { refreshAll } from '$app/navigation'
  import { resolve } from '$app/paths'
  import YearCard from '#lib/components/YearCard.svelte'
  import { Button } from '#lib/components/ui/button/index.ts'
  import { today } from '#lib/format.ts'
  import { recapByYear } from '#lib/receipts/recap.ts'
  import { markDeclared } from '#lib/receipts/store.ts'
  import { authClient } from '#lib/account/client.ts'
  import { getAccountKey, setAccountKey } from '#lib/sync/accountKey.ts'
  import { sync } from '#lib/sync/sync.ts'
  import type { PageProps } from './$types'

  let { data }: PageProps = $props()
  const recaps = $derived(recapByYear(data.receipts, data.declaredYears, today()))

  let accountKey = $state(getAccountKey())
  let syncStatus = $state('')

  // At each visit of the recap, after any change made on another screen.
  async function syncReceipts(key: Uint8Array) {
    syncStatus = 'Je mets tes reçus à jour…'
    try {
      await sync(key)
    } catch {
      syncStatus = "La synchro n'a pas marché : tes reçus restent sur cet appareil. Réessaie plus tard."
      return
    }
    syncStatus = 'Tes reçus sont à jour sur tous tes appareils.'
    await refreshAll()
  }

  onMount(() => {
    if (accountKey) void syncReceipts(accountKey)
  })

  // The receipts stay on this device; only the account key is forgotten.
  async function signOut() {
    await authClient.signOut()
    setAccountKey(undefined)
    accountKey = undefined
    syncStatus = ''
  }

  async function declare(taxYear: number) {
    await markDeclared(taxYear)
    await refreshAll()
  }
</script>

<svelte:head>
  <title>L'État me doit</title>
</svelte:head>

<h1 class="text-3xl font-bold">L'État me doit</h1>
{#if recaps.length === 0}
  <p class="mt-4">Dépose ton premier reçu de don : on te dit quoi déclarer, et dans quelle case.</p>
{:else}
  <ul class="mt-6 grid gap-4">
    {#each recaps as recap (recap.taxYear)}
      <li><YearCard {recap} ondeclared={() => void declare(recap.taxYear)} /></li>
    {/each}
  </ul>
{/if}
<Button href={resolve('/recu/nouveau')} size="lg" class="mt-6 w-full">Ajouter un reçu</Button>
<section class="mt-10 grid gap-3 border-t pt-6" aria-label="Ton compte">
  <p role="status" class="text-sm">{syncStatus}</p>
  {#if accountKey}
    <Button variant="ghost" onclick={() => void signOut()}>Me déconnecter</Button>
    <Button href={resolve('/compte/supprimer')} variant="ghost">Supprimer mon compte</Button>
  {:else}
    <Button href={resolve('/compte/code-secret')} variant="outline">Retrouver mes reçus sur tous mes appareils</Button>
    <p class="text-sm text-muted-foreground">
      Avec un compte, tes reçus sont chiffrés sur ton appareil avant d'être envoyés : personne d'autre ne peut les lire,
      pas même nous.
    </p>
  {/if}
</section>
