<script lang="ts">
  import Icon from '@letatmedoit/ui/components/icon/Icon.svelte'
  import { Button } from '@letatmedoit/ui/components/ui/button/index.ts'
  import { formatDate, today } from '@letatmedoit/core/format/format.ts'
  import { RULES } from '@letatmedoit/core/tax/rules/index.ts'
  import { isOwing } from '@letatmedoit/core/tax/years.ts'
  import { getVersion } from '@tauri-apps/api/app'
  import { isTauri } from '@tauri-apps/api/core'
  import { toast } from 'svelte-sonner'
  import ExternalLink from '#lib/components/ExternalLink.svelte'
  import RemindButton from '#lib/components/RemindButton.svelte'
  import SettingsRow from '#lib/components/SettingsRow.svelte'
  import StateBadge from '#lib/components/StateBadge.svelte'
  import Trash from '#lib/components/Trash.svelte'
  import { donations, refresh } from '#lib/donations.svelte.ts'
  import { revealFolder } from '#lib/platform/openLink.ts'
  import { exportReceipts, importReceipts } from '#lib/receipts/transfer.ts'
  import { folderName } from '#lib/platform/folderName.ts'
  import { pickedDisk, pickFolder } from '#lib/platform/files.ts'
  import { chooseHome, home } from '#lib/storage/home.svelte.ts'
  import { receiptStore } from '#lib/storage/index.ts'
  import { join } from '@tauri-apps/api/path'
  import { rulesState } from '#lib/receipts/boxes.ts'

  const SOURCE = 'https://github.com/LeoPenaguin/letatmedoit'

  const { years } = $derived(donations)
  let version = $state('')

  $effect(() => {
    if (!isTauri()) return
    void getVersion().then((value) => (version = value))
  })

  async function openFolder() {
    try {
      await revealFolder(home.folder)
    } catch (error) {
      toast(`Le dossier n'a pas pu s'ouvrir : ${String(error)}`)
    }
  }

  async function exportAll() {
    try {
      const chosen = await pickFolder('Où ranger votre export ?')
      if (!chosen) return
      const name = `Export L'État me doit ${today()}`
      const count = await exportReceipts(receiptStore, pickedDisk(await join(chosen, name)))
      toast(`${String(count)} reçu${plural(count)} exporté${plural(count)} dans « ${name} ».`)
    } catch (error) {
      toast(`L'export n'a pas abouti : ${String(error)}`)
    }
  }

  async function importAll() {
    try {
      if (home.status !== 'ready' && !(await chooseHome())) return
      const chosen = await pickFolder('Choisissez le dossier de votre export')
      if (!chosen) return
      const { added, skipped } = await importReceipts(pickedDisk(chosen), receiptStore)
      const left = skipped > 0 ? `, ${String(skipped)} déjà là ou illisible${plural(skipped)}` : ''
      toast(`${String(added)} reçu${plural(added)} repris${left}.`)
      await refresh()
    } catch (error) {
      toast(`Cet export n'a pas pu être repris : ${String(error)}`)
    }
  }

  const plural = (count: number) => (count > 1 ? 's' : '')
  const checkedOn = RULES.map((rules) => rulesState(rules).checkedOn)
    .toSorted()
    .at(-1)
</script>

<svelte:head>
  <title>Réglages</title>
</svelte:head>

<header data-tauri-drag-region class="flex h-13 shrink-0 items-center px-10 max-sm:px-4">
  <h1 class="text-[15px] font-semibold">Réglages</h1>
</header>
<div class="@container px-10 pb-6 max-sm:px-4">
  <div class="max-w-205">
    <SettingsRow
      id="where"
      title="Dossier des reçus"
      text="De simples fichiers, rangés par année. L'appli n'envoie rien."
    >
      {#if home.folder && isTauri()}
        <p class="flex items-center gap-2.5" title={home.folder}>
          <Icon name="folder-open-bold-duotone" class="text-primary size-5.25" />
          <span class="min-w-0 break-words">{folderName(home.folder)}</span>
        </p>
      {:else}
        <p>Vous choisirez le dossier en ajoutant votre premier reçu.</p>
      {/if}
      {#if isTauri()}
        <div class="flex flex-wrap gap-2.5">
          {#if home.folder}
            <Button size="control" variant="outline" onclick={openFolder}>Ouvrir le dossier</Button>
          {/if}
          <Button size="control" variant="outline" disabled={home.moving} onclick={() => chooseHome()}>
            {home.folder ? 'Changer de dossier' : 'Choisir un dossier'}
          </Button>
        </div>
        <div aria-live="polite" class="empty:hidden">
          {#if home.moving}<p>Rangement de vos reçus…</p>{/if}
        </div>
        {#if home.failure}
          <p class="text-destructive break-words" role="alert">{home.failure}</p>
        {/if}
      {/if}
      <p class="text-muted-foreground text-xs">
        Ces fichiers ne sont pas chiffrés : qui a accès au dossier peut les lire. S'il est synchronisé, par iCloud Drive
        ou Dropbox par exemple, ce service les reçoit.
      </p>
    </SettingsRow>

    <SettingsRow
      id="reminders"
      title="Rappels"
      text="Les derniers jours pour déclarer ou réclamer, deux semaines avant."
    >
      {#if years.some(isOwing)}
        <div><RemindButton {years} name="dons" label="Ajouter les dates au calendrier" hasIcon /></div>
      {:else}
        <p class="text-muted-foreground">Aucune date à retenir pour le moment.</p>
      {/if}
    </SettingsRow>

    {#if isTauri()}
      <SettingsRow
        id="export"
        title="Copie de sauvegarde"
        text="Tous les reçus, avec un tableau lisible dans un tableur. La reprendre ne crée pas de doublon."
      >
        <div class="flex flex-wrap gap-2.5">
          <Button size="control" variant="outline" onclick={exportAll}>
            <Icon name="download-minimalistic-bold-duotone" />Exporter
          </Button>
          <Button size="control" variant="outline" onclick={importAll}>
            <Icon name="upload-minimalistic-bold-duotone" />Reprendre un export
          </Button>
        </div>
      </SettingsRow>
    {/if}

    <SettingsRow
      id="rules"
      title="Règles fiscales"
      text={`Relues sur les sites officiels le ${formatDate(checkedOn ?? '')}. Une nouvelle version de l'appli les met à jour.`}
    >
      <ul>
        {#each RULES.toReversed() as rules (rules.taxYear)}
          <li class="border-border flex items-center justify-between gap-3 border-b py-2.5 first:pt-0 last:border-b-0">
            {`Dons ${String(rules.taxYear)}`}
            {#if rulesState(rules).provisional}
              <StateBadge tone="provisional" text="Provisoires" />
            {:else}
              <StateBadge tone="success" text="À jour" />
            {/if}
          </li>
        {/each}
      </ul>
    </SettingsRow>

    <SettingsRow id="trash" title="Corbeille" text="Les reçus supprimés restent ici, avec leur fichier.">
      <Trash />
    </SettingsRow>

    <SettingsRow id="about" title="À propos" text={`${version ? `Version ${version}, l` : 'L'}icence AGPL-3.0.`}>
      <p>Un logiciel libre : tout le monde peut lire son code, le vérifier et l'améliorer.</p>
      <div class="flex flex-wrap gap-2.5">
        <ExternalLink size="control" url={SOURCE} label="Voir le code source" />
        <ExternalLink size="control" url={`${SOURCE}/blob/main/LICENSE`} label="Lire la licence" />
      </div>
      <p class="text-muted-foreground text-xs">
        Icônes Solar, par 480 Design, sous licence CC BY 4.0, couleurs modifiées.
      </p>
    </SettingsRow>
  </div>
</div>
