<script lang="ts">
  import Icon from '@letatmedoit/ui/components/icon/Icon.svelte'
  import { Button } from '@letatmedoit/ui/components/ui/button/index.ts'
  import { reading } from '#lib/reading.svelte.ts'
  import { chooseHome, home, openHome } from '#lib/storage/home.svelte.ts'

  const missing = $derived(home.status === 'missing')
  const title = $derived(missing ? 'Vos reçus sont introuvables' : 'Où ranger vos reçus ?')
  const waiting = $derived(reading.queue.length)

  function cancel() {
    reading.queue = []
    reading.byHand = false
  }
</script>

<svelte:head>
  <title>{title}</title>
</svelte:head>

<div class="m-auto flex w-full max-w-204 flex-col gap-6 p-7 max-sm:p-4">
  <div class="bg-panel flex flex-col gap-4 rounded-lg px-7.5 py-8 max-sm:px-4">
    <h1 class="font-display text-[35px] leading-tight">{title}</h1>
    {#if missing}
      {#if home.folder}
        <p class="break-words">{`Ils étaient dans « ${home.folder} ».`}</p>
      {/if}
      <p>
        Si le dossier est sur un disque, branchez-le puis réessayez. Si vous l'avez déplacé ou renommé, choisissez-le à
        nouveau. Si vous l'avez supprimé, regardez dans la corbeille de votre ordinateur, ou choisissez un nouveau
        dossier pour repartir de zéro.
      </p>
    {:else}
      <p>
        {waiting > 0
          ? `${waiting > 1 ? `Vos ${String(waiting)} reçus attendent` : 'Votre reçu attend'}. `
          : ''}Choisissez le dossier que vous voulez : vos fichiers y gardent leur nom, rangés par année.
      </p>
      {#if home.status === 'old'}
        <p>Les reçus déjà ajoutés y seront déplacés. Chaque copie est vérifiée avant que l'ancienne ne soit retirée.</p>
      {/if}
      <p class="text-xs">
        Avec un dossier synchronisé, comme iCloud Drive ou Dropbox, vos fichiers sont aussi envoyés à ce service.
        L'appli, elle, n'envoie rien.
      </p>
    {/if}
    <div aria-live="polite" class="empty:hidden">
      {#if home.moving}<p>Rangement de vos reçus…</p>{/if}
    </div>
    {#if home.failure}
      <p class="text-destructive break-words" role="alert">{home.failure}</p>
    {/if}
  </div>
  <div class="flex flex-wrap gap-2.5">
    {#if missing}
      <Button size="control" disabled={home.moving} onclick={openHome}>Réessayer</Button>
    {/if}
    <Button
      size="control"
      variant={missing ? 'outline' : 'default'}
      disabled={home.moving}
      onclick={() => chooseHome()}
    >
      <Icon name="folder-open-bold-duotone" />Choisir un dossier
    </Button>
    {#if home.status === 'none'}
      <Button size="control" variant="outline" disabled={home.moving} onclick={cancel}>Annuler</Button>
    {/if}
  </div>
</div>
