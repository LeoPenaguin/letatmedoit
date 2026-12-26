<script lang="ts">
  import { Button } from '@letatmedoit/ui/components/ui/button/index.ts'
  import { chooseHome, home, openHome } from '#lib/storage/home.svelte.ts'

  const missing = $derived(home.status === 'missing')
  const title = $derived(missing ? 'Je ne trouve plus tes reçus' : 'Où veux-tu ranger tes reçus ?')
</script>

<svelte:head>
  <title>{title}</title>
</svelte:head>

<div class="flex flex-col gap-6">
  <h1 class="text-[32px] font-semibold">{title}</h1>
  {#if missing}
    {#if home.folder}
      <p class="break-words">{`Ils étaient dans « ${home.folder} ».`}</p>
    {/if}
    <p>
      Si le dossier est sur un disque, branche-le puis réessaie. Si tu l'as déplacé ou renommé, montre-moi où il est.
    </p>
  {:else}
    <p>Choisis le dossier que tu veux. Tes fichiers y gardent leur nom, rangés par année.</p>
    {#if home.status === 'old'}
      <p>Les reçus que tu as déjà ajoutés y seront déplacés. Je vérifie chaque copie avant de retirer l'ancienne.</p>
    {/if}
    <p class="text-muted-foreground">
      Avec un dossier synchronisé, comme iCloud Drive ou Dropbox, tes fichiers sont aussi envoyés à ce service. L'appli,
      elle, n'envoie rien.
    </p>
  {/if}

  <div aria-live="polite">
    {#if home.moving}
      <p>Je range tes reçus…</p>
    {/if}
  </div>
  {#if home.failure}
    <p class="text-destructive break-words" role="alert">{home.failure}</p>
  {/if}

  <div class="flex flex-wrap gap-3">
    {#if missing}
      <Button size="lg" disabled={home.moving} onclick={openHome}>Réessayer</Button>
      <Button size="lg" variant="outline" disabled={home.moving} onclick={() => chooseHome()}>Montrer où il est</Button>
      <Button size="lg" variant="outline" disabled={home.moving} onclick={() => chooseHome({ startAgain: true })}>
        Repartir d'un autre dossier
      </Button>
    {:else}
      <Button size="lg" disabled={home.moving} onclick={() => chooseHome()}>Choisir un dossier</Button>
    {/if}
  </div>
</div>
