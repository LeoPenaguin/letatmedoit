<script lang="ts">
  import { Button } from '@letatmedoit/ui/components/ui/button/index.ts'
  import * as Field from '@letatmedoit/ui/components/ui/field/index.ts'
  import * as Item from '@letatmedoit/ui/components/ui/item/index.ts'
  import * as RadioGroup from '@letatmedoit/ui/components/ui/radio-group/index.ts'
  import { formatDate, today } from '@letatmedoit/core/format/format.ts'
  import { RULES } from '@letatmedoit/core/tax/rules/index.ts'
  import { getVersion } from '@tauri-apps/api/app'
  import { isTauri } from '@tauri-apps/api/core'
  import { setMode, userPrefersMode } from 'mode-watcher'
  import { toast } from 'svelte-sonner'
  import type { YearSummary } from '@letatmedoit/core/tax/years.ts'
  import RemindButton from '#lib/components/RemindButton.svelte'
  import Trash from '#lib/components/Trash.svelte'
  import { openLink, revealFolder } from '#lib/platform/openLink.ts'
  import { loadDonations } from '#lib/receipts/load.ts'
  import { exportReceipts, importReceipts } from '#lib/receipts/transfer.ts'
  import { pickedDisk, pickFolder } from '#lib/platform/files.ts'
  import { chooseHome, home } from '#lib/storage/home.svelte.ts'
  import { receiptStore } from '#lib/storage/index.ts'
  import { join } from '@tauri-apps/api/path'
  import { rulesState } from '#lib/receipts/boxes.ts'

  const SOURCE = 'https://github.com/LeoPenaguin/letatmedoit'
  const MODES = [
    { value: 'system', label: "Comme l'appareil" },
    { value: 'light', label: 'Clair' },
    { value: 'dark', label: 'Sombre' },
  ] as const

  let years: YearSummary[] = $state([])

  $effect(() => {
    loadDonations()
      .then((donations) => (years = donations.years))
      .catch(() => (years = []))
  })
  let version = $state('')

  $effect(() => {
    if (!isTauri()) return
    void getVersion().then((value) => (version = value))
  })

  // mode-watcher keeps the choice in the app's storage: it stays after a restart.
  // Set from the choice itself, never from an effect: setMode also reads the mode, so an effect would run forever.
  function chooseAppearance(value: string) {
    const mode = MODES.find((candidate) => candidate.value === value)
    if (mode) setMode(mode.value)
  }

  async function open(task: () => Promise<void>) {
    try {
      await task()
    } catch (error) {
      toast(`Je n'ai pas pu l'ouvrir : ${String(error)}`)
    }
  }

  async function exportAll() {
    try {
      const chosen = await pickFolder('Où ranger ton export ?')
      if (!chosen) return
      const name = `Export L'État me doit ${today()}`
      const count = await exportReceipts(receiptStore, pickedDisk(await join(chosen, name)))
      toast(`${String(count)} reçu${count > 1 ? 's' : ''} exporté${count > 1 ? 's' : ''} dans « ${name} ».`)
    } catch (error) {
      toast(`L'export n'a pas abouti : ${String(error)}`)
    }
  }

  async function importAll() {
    try {
      if (home.status !== 'ready' && !(await chooseHome())) return
      const chosen = await pickFolder('Choisis le dossier de ton export')
      if (!chosen) return
      const { added, skipped } = await importReceipts(pickedDisk(chosen), receiptStore)
      toast(
        `${String(added)} reçu${added > 1 ? 's' : ''} repris${skipped > 0 ? `, ${String(skipped)} déjà là ou illisible${skipped > 1 ? 's' : ''}` : ''}.`,
      )
      years = (await loadDonations()).years
    } catch (error) {
      toast(`Je n'ai pas pu reprendre cet export : ${String(error)}`)
    }
  }

  const rulesLine = (taxYear: number) => {
    const rules = RULES.find((candidate) => candidate.taxYear === taxYear)
    if (!rules) return ''
    const { provisional, checkedOn } = rulesState(rules)
    return `${provisional ? 'Provisoires' : 'À jour'}, vérifiées le ${formatDate(checkedOn)}.`
  }
</script>

<svelte:head>
  <title>Réglages</title>
</svelte:head>

<div class="flex flex-col gap-8">
  <h1 class="text-[32px] font-semibold">Réglages</h1>

  <section class="flex flex-col gap-3" aria-labelledby="where">
    <h2 id="where" class="text-[21px] font-semibold">Où sont tes reçus</h2>
    {#if home.folder && isTauri()}
      <p class="break-words">{`Dans « ${home.folder} », rangés par année.`}</p>
      <p>
        Ce sont de simples fichiers, pas chiffrés par l'appli : qui a accès à ce dossier peut les lire. L'appli n'envoie
        rien. Si le dossier est synchronisé, par iCloud Drive ou Dropbox par exemple, ce service reçoit tes fichiers.
      </p>
    {:else}
      <p>Tu choisiras le dossier au moment d'ajouter ton premier reçu.</p>
    {/if}
    {#if isTauri()}
      <div class="flex flex-wrap gap-3">
        {#if home.folder}
          <Button size="lg" variant="outline" onclick={() => open(async () => revealFolder(home.folder))}>
            Ouvrir le dossier
          </Button>
        {/if}
        <Button size="lg" variant="outline" disabled={home.moving} onclick={() => chooseHome()}>
          {home.folder ? 'Changer de dossier' : 'Choisir un dossier'}
        </Button>
      </div>
      <div aria-live="polite">
        {#if home.moving}<p>Je range tes reçus…</p>{/if}
      </div>
      {#if home.failure}
        <p class="text-destructive break-words" role="alert">{home.failure}</p>
      {/if}
    {/if}
  </section>

  <Trash />

  <section class="flex flex-col gap-3" aria-labelledby="reminders">
    <h2 id="reminders" class="text-[21px] font-semibold">Rappels</h2>
    <p>
      {years.some((year) => year.status !== 'declared')
        ? 'Ajoute à ton calendrier les derniers jours pour déclarer ou réclamer tes dons. Calendrier te prévient deux semaines avant.'
        : 'Aucune date à retenir pour le moment.'}
    </p>
    <div>
      <RemindButton {years} name="dons" label="Ajouter les dates à mon calendrier" />
    </div>
  </section>

  <section class="flex flex-col gap-3" aria-labelledby="appearance">
    <h2 id="appearance" class="text-[21px] font-semibold">Apparence</h2>
    <Field.Set>
      <Field.Legend id="appearance-legend" class="sr-only">Apparence</Field.Legend>
      <RadioGroup.Root bind:value={() => userPrefersMode.current, chooseAppearance} aria-labelledby="appearance-legend">
        {#each MODES as mode (mode.value)}
          <Field.Field orientation="horizontal">
            <RadioGroup.Item value={mode.value} id={`mode-${mode.value}`} />
            <Field.Label for={`mode-${mode.value}`}>{mode.label}</Field.Label>
          </Field.Field>
        {/each}
      </RadioGroup.Root>
    </Field.Set>
  </section>

  {#if isTauri()}
    <section class="flex flex-col gap-3" aria-labelledby="export">
      <h2 id="export" class="text-[21px] font-semibold">Exporter</h2>
      <p>
        Une copie de tes reçus, rangés par année, avec un tableau lisible dans un tableur. Tu peux la reprendre ici ou
        sur un autre Mac, sans créer de doublon.
      </p>
      <div class="flex flex-wrap gap-3">
        <Button size="lg" variant="outline" onclick={exportAll}>Exporter mes reçus</Button>
        <Button size="lg" variant="outline" onclick={importAll}>Reprendre un export</Button>
      </div>
    </section>
  {/if}

  <section class="flex flex-col gap-3" aria-labelledby="rules">
    <h2 id="rules" class="text-[21px] font-semibold">Règles fiscales</h2>
    <p>Chaque année a ses règles, relues sur les sites officiels. Une nouvelle version de l'appli les met à jour.</p>
    <Item.Group>
      {#each RULES.toReversed() as rules (rules.taxYear)}
        <Item.Root variant="outline" role="listitem">
          <Item.Content>
            <Item.Title>{`Dons ${String(rules.taxYear)}`}</Item.Title>
            <Item.Description>{rulesLine(rules.taxYear)}</Item.Description>
          </Item.Content>
        </Item.Root>
      {/each}
    </Item.Group>
  </section>

  <section class="flex flex-col gap-3" aria-labelledby="about">
    <h2 id="about" class="text-[21px] font-semibold">À propos</h2>
    <p>
      {`L'État me doit${version ? `, version ${version}` : ''}. Un logiciel libre, sous licence AGPL-3.0 : tout le monde peut lire son code, le vérifier et l'améliorer.`}
    </p>
    <div class="flex flex-wrap gap-3">
      <Button size="lg" variant="outline" onclick={() => open(async () => openLink(SOURCE))}>
        Voir le code source
      </Button>
      <Button size="lg" variant="outline" onclick={() => open(async () => openLink(`${SOURCE}/blob/main/LICENSE`))}>
        Lire la licence
      </Button>
    </div>
  </section>
</div>
