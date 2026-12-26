<script lang="ts">
  import Icon from '@letatmedoit/ui/components/icon/Icon.svelte'
  import { Button } from '@letatmedoit/ui/components/ui/button/index.ts'
  import { today } from '@letatmedoit/core/format/format.ts'
  import { RULES } from '@letatmedoit/core/tax/rules/index.ts'
  import { resolve } from '$app/paths'
  import { donations } from '#lib/donations.svelte.ts'
  import { pickFiles, typeByHand } from '#lib/reading.svelte.ts'
  import DropZone from './DropZone.svelte'

  // The oldest donations that can still be claimed today.
  const oldest = RULES.find(({ claimDeadline }) => today() <= claimDeadline.date)?.taxYear

  const PROMISES = [
    {
      icon: 'lock-keyhole-minimalistic-bold-duotone',
      title: "L'appli n'envoie rien",
      text: 'Les reçus sont lus sur votre Mac, et rangés où vous voulez.',
    },
    {
      icon: 'check-circle-bold-duotone',
      title: 'Des règles vérifiées',
      text: 'Relues sur les sites officiels, année par année.',
    },
    { icon: 'book-2-bold-duotone', title: 'Un code ouvert', text: 'Tout le monde peut le lire et le vérifier.' },
  ] as const
</script>

<div class="m-auto flex w-full max-w-204 flex-col gap-6 p-7 max-sm:p-4">
  <div class="bg-panel flex flex-col rounded-lg px-7.5 py-7 max-sm:px-4">
    <h1 class="font-display text-[35px] leading-tight">Combien l'État vous doit-il ?</h1>
    <p class="mt-1 mb-5 text-[16px]">
      {#if donations.drafts.length > 0}
        Vérifiez les reçus déjà lus pour le savoir.
      {:else}
        {`Déposez vos reçus de dons pour le savoir.${oldest ? ` Vous pouvez réclamer jusqu'à ceux de ${String(oldest)}.` : ''}`}
      {/if}
    </p>
    <DropZone size="large" />
  </div>
  <div class="flex flex-wrap gap-2.5">
    {#if donations.drafts.length > 0}
      <Button size="control" href={resolve('/check')}>
        <Icon name="inbox-bold-duotone" />Vérifier les reçus
      </Button>
    {/if}
    <Button size="control" variant={donations.drafts.length > 0 ? 'outline' : 'default'} onclick={pickFiles}>
      <Icon name="folder-open-bold-duotone" />Choisir des fichiers
    </Button>
    <Button size="control" variant="outline" onclick={typeByHand}>
      <Icon name="pen-bold-duotone" />Remplir à la main
    </Button>
  </div>
  <ul class="border-border grid gap-6 border-t pt-6 sm:grid-cols-3">
    {#each PROMISES as { icon, title, text } (title)}
      <li>
        <Icon name={icon} class="text-primary mb-1.5 size-5.25" />
        <p class="font-semibold">{title}</p>
        <p class="text-muted-foreground mt-1">{text}</p>
      </li>
    {/each}
  </ul>
</div>
