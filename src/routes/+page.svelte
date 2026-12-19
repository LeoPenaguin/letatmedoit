<script lang="ts">
  import { onMount } from 'svelte'
  import { refreshAll } from '$app/navigation'
  import { resolve } from '$app/paths'
  import CalendarPlus from '@lucide/svelte/icons/calendar-plus'
  import Download from '@lucide/svelte/icons/download'
  import MonitorSmartphone from '@lucide/svelte/icons/monitor-smartphone'
  import PenLine from '@lucide/svelte/icons/pen-line'
  import FileCard from '#lib/components/FileCard.svelte'
  import OwedFrame from '#lib/components/OwedFrame.svelte'
  import ReceiptDrop from '#lib/components/ReceiptDrop.svelte'
  import YearSection from '#lib/components/YearSection.svelte'
  import { Button } from '#lib/components/ui/button/index.ts'
  import { downloadFile } from '#lib/download.ts'
  import { formatDate, formatEuros, today } from '#lib/format.ts'
  import { remindersCalendar } from '#lib/reminders/calendar.ts'
  import { importFiles } from '#lib/receipts/importFiles.ts'
  import { owedSummary } from '#lib/receipts/owed.ts'
  import { recapByYear } from '#lib/receipts/recap.ts'
  import { markDeclared, unmarkDeclared } from '#lib/receipts/store.ts'
  import { getAccountKey } from '#lib/sync/accountKey.ts'
  import { sync } from '#lib/sync/sync.ts'
  import type { PageProps } from './$types'

  let { data }: PageProps = $props()
  const recaps = $derived(recapByYear(data.receipts, data.declaredYears, today()))
  const owed = $derived(owedSummary(recaps))

  const accountKey = getAccountKey()
  let syncStatus = $state('')
  let remindersStatus = $state('')
  let importStatus = $state('')
  let importing = $state(false)

  const plural = (count: number, one: string, many: string) => `${String(count)} ${count > 1 ? many : one}`

  function importSummary(created: number, skipped: number) {
    const ignored = skipped ? ` ${plural(skipped, 'fichier ignoré', 'fichiers ignorés')} : ni PDF ni image.` : ''
    if (!created) return `Je ne sais lire que les PDF et les images : aucun brouillon créé.`
    return `${plural(created, 'brouillon créé', 'brouillons créés')} : vérifie-les avant de les enregistrer.${ignored}`
  }

  async function dropReceipts(files: File[]) {
    importing = true
    try {
      const { created, skipped } = await importFiles(files, (done) => {
        importStatus = `Je lis tes reçus : ${String(done + 1)} sur ${String(files.length)}…`
      })
      importStatus = importSummary(created, skipped)
    } catch {
      importStatus =
        "Je n'ai pas pu garder tous tes brouillons sur cet appareil. Vérifie qu'il reste de la place, ou essaie hors navigation privée."
    }
    importing = false
    await refreshAll()
  }

  function addReminders() {
    downloadFile(
      'rappels-letatmedoit.ics',
      'text/calendar',
      remindersCalendar(today(), new Date(), `${location.origin}/`),
    )
    remindersStatus = 'Ouvre le fichier téléchargé pour ajouter les rappels à ton calendrier.'
  }

  const STEPS = [
    {
      title: 'Dépose ton reçu',
      detail: 'Photo, PDF ou capture, depuis ton téléphone ou ton ordinateur.',
    },
    {
      title: 'On le lit pour toi',
      detail: "Sur ton appareil : ton reçu n'est envoyé nulle part pour être lu.",
    },
    {
      title: 'On te dit quoi déclarer',
      detail: "Le montant, la case de ta déclaration, et jusqu'à quand.",
    },
  ]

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

  async function declare(taxYear: number, declared: boolean) {
    await (declared ? markDeclared(taxYear) : unmarkDeclared(taxYear))
    await refreshAll()
  }
</script>

<!-- A big black icon on a yellow tag, like the years and the deadlines. -->
{#snippet iconTag(Icon: typeof Download)}
  <span aria-hidden="true" class="rounded-hand bg-accent p-1.5 text-accent-foreground"><Icon class="size-6" /></span>
{/snippet}

<svelte:head>
  <title>Tes dons, ce que l'État te doit et où le déclarer · L'État me doit</title>
</svelte:head>

{#snippet addReceipts()}
  <div class="mt-10"><ReceiptDrop busy={importing} onfiles={(files: File[]) => void dropReceipts(files)} /></div>
  <!-- Typed in from what one knows of the donation: the receipt need not be in the app, only kept somewhere. -->
  <Button href={resolve('/recu/nouveau')} variant="outline" class="mt-6 min-h-14 w-full gap-3">
    {@render iconTag(PenLine)}Remplir un reçu à la main
  </Button>
  <p class="mt-2 text-sm text-muted-foreground">
    Pas de fichier sous la main ? Tape juste ce qui est écrit sur ton reçu.
  </p>
  <p role="status" class="mt-2 text-sm">{importStatus}</p>
  {#if data.drafts.length > 0}
    <section aria-labelledby="drafts" class="mt-8 grid gap-3">
      <h2 id="drafts" class="wave-b text-base">
        {`À vérifier (${String(data.drafts.length)})`}
      </h2>
      <ul
        class="grid grid-cols-2 gap-4 sm:grid-cols-3 [&>li:nth-child(3n)]:rotate-[-0.4deg] [&>li:nth-child(3n+1)]:-rotate-1 [&>li:nth-child(3n+2)]:rotate-[0.7deg]"
      >
        {#each data.drafts as { id, fields, file } (id)}
          <li>
            <FileCard
              dashed
              href={resolve('/recu/brouillon/[id]', { id })}
              title={fields.organization ?? 'Organisme à compléter'}
              detail={`${file.name} · ${fields.date ? `don du ${formatDate(fields.date)}` : 'date à compléter'}`}
              aside={fields.amountCents === undefined ? '? €' : formatEuros(fields.amountCents)}
            />
          </li>
        {/each}
      </ul>
    </section>
  {/if}
{/snippet}

{#if recaps.length === 0}
  <p class="font-mono text-xs tracking-wider text-muted-foreground uppercase">Cadre 1 · Tes dons</p>
  <h1 class="mt-2 text-6xl">Tes dons te rapportent de l'argent.</h1>
  <p class="mt-4 text-lg font-medium">On t'aide à le récupérer, sans rien comprendre aux impôts.</p>
  <ol class="mt-8 grid gap-5">
    {#each STEPS as step, index (step.title)}
      <li class="flex gap-3">
        <span
          aria-hidden="true"
          class="grid size-9 shrink-0 place-items-center bg-foreground font-mono text-sm font-extrabold text-background"
        >
          {`0${String(index + 1)}`}
        </span>
        <span class="pt-1.5">
          <span class="block font-mono font-extrabold uppercase">{step.title}</span>
          <span class="mt-1 block text-muted-foreground">{step.detail}</span>
        </span>
      </li>
    {/each}
  </ol>
  {@render addReceipts()}
{:else}
  {#if owed}
    <OwedFrame summary={owed} />
  {:else}
    <h1 class="text-6xl">Tes dons</h1>
  {/if}
  {@render addReceipts()}
  <ul class="mt-10 grid gap-10">
    {#each recaps as recap (recap.taxYear)}
      <li>
        <YearSection
          {recap}
          ondeclared={() => void declare(recap.taxYear, true)}
          onundeclared={() => void declare(recap.taxYear, false)}
        />
      </li>
    {/each}
  </ul>
{/if}
<!-- What goes beyond this year's receipts, in a band of ink the whole width of the screen, like the causes wall at the
     top: it closes the page and keeps it apart from the years and their receipts. -->
<div
  class="relative left-1/2 mt-16 -mb-12 w-dvw -translate-x-1/2 bg-foreground py-10 text-background **:data-[slot=button]:shadow-accent"
>
  <div
    class="mx-auto grid max-w-xl gap-8 pr-[max(env(safe-area-inset-right),1.5rem)] pl-[max(env(safe-area-inset-left),1.5rem)]"
  >
    <section class="grid gap-2" aria-label="Rappels">
      <Button variant="outline" class="min-h-14 gap-3" onclick={addReminders}>
        {@render iconTag(CalendarPlus)}Ajouter les rappels à mon calendrier
      </Button>
      <p class="text-sm">
        Le 15 décembre pour tes derniers dons de l'année, le 10 avril pour ta déclaration. Chaque année.
      </p>
      <p role="status" class="text-sm">{remindersStatus}</p>
    </section>
    {#if recaps.length > 0}
      <Button href={resolve('/export')} variant="outline" class="min-h-14 w-full gap-3">
        {@render iconTag(Download)}Exporter mes reçus
      </Button>
    {/if}
    <section class="grid gap-2" aria-label="Ton compte">
      <p role="status" class="text-sm">{syncStatus}</p>
      {#if data.email}
        {#if !accountKey}
          <p class="text-sm">
            Tes reçus ne se mettent pas à jour sur tes autres appareils tant que tu n'as pas tapé ton code secret : on
            te le redemande à chaque ouverture de l'appli.
          </p>
          <Button href={resolve('/compte/code-secret')} variant="outline">Taper mon code secret</Button>
        {/if}
      {:else}
        <Button href={resolve('/compte/connexion')} variant="outline" class="min-h-14 gap-3">
          {@render iconTag(MonitorSmartphone)}Retrouver mes reçus sur tous mes appareils
        </Button>
        <p class="text-sm">
          Avec un compte, tes reçus sont chiffrés sur ton appareil avant d'être envoyés : personne d'autre ne peut les
          lire, pas même nous.
        </p>
      {/if}
    </section>
  </div>
</div>
