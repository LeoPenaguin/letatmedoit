<script lang="ts">
  import { untrack } from 'svelte'
  import { resolve } from '$app/paths'
  import { Button } from '#lib/components/ui/button/index.ts'
  import { Input } from '#lib/components/ui/input/index.ts'
  import { Label } from '#lib/components/ui/label/index.ts'
  import { formatAmountInput, parseEuros, today } from '#lib/format.ts'
  import { readReceipt } from '#lib/reader/readReceipt.ts'
  import { toStoredFile, type Draft, type Receipt } from '#lib/receipts/store.ts'
  import type { DonationKind } from '#lib/tax/types.ts'

  // receipt: the one being corrected, if any; draft: a file read beforehand, to check. onsave rejects when the receipt
  // could not be kept.
  let { receipt, draft, onsave }: { receipt?: Receipt; draft?: Draft; onsave: (receipt: Receipt) => Promise<void> } =
    $props()

  const KINDS: { kind: DonationKind; label: string; hint: string }[] = [
    { kind: 'generalInterest', label: 'Intérêt général (66 %)', hint: 'La plupart des associations et fondations.' },
    {
      kind: 'personsInNeed',
      label: 'Aide aux personnes en difficulté (75 %)',
      hint: 'Repas, soins ou logement gratuits : Restos du cœur, Secours populaire…',
    },
  ]

  // The fields start from the receipt being corrected, or from what was read on the draft; later changes of the props
  // do not reset what is typed.
  const initial = untrack(() => receipt ?? (draft && { ...draft.fields, file: draft.file }))
  let files = $state<FileList>()
  let organization = $state(initial?.organization ?? '')
  let amount = $state(initial?.amountCents === undefined ? '' : formatAmountInput(initial.amountCents))
  let date = $state(initial?.date ?? '')
  let kind = $state<DonationKind>(initial?.kind ?? 'generalInterest')
  let number = $state(initial?.number)
  const id = untrack(() => receipt?.id) ?? crypto.randomUUID()
  // The file kept with the receipt, opened in a new tab; the URL is released with the form.
  const fileUrl = initial?.file && URL.createObjectURL(new Blob([initial.file.bytes], { type: initial.file.type }))
  $effect(() => () => {
    if (fileUrl) URL.revokeObjectURL(fileUrl)
  })
  let amountError = $state('')
  let saveError = $state('')
  let readStatus = $state('')
  let dragging = $state(false)
  let camera = $state<HTMLInputElement>()

  // A file dropped on the zone counts as a file chosen in the field.
  function drop(event: DragEvent) {
    event.preventDefault()
    dragging = false
    if (!event.dataTransfer?.files.length) return
    files = event.dataTransfer.files
    void read()
  }

  // Reads the chosen file on the device and fills the empty fields; the person checks them before saving.
  async function read() {
    const file = files?.[0]
    if (!file) return
    readStatus = 'Je lis ton reçu…'
    const fields = await readReceipt(file).catch(() => undefined)
    if (!fields) {
      readStatus = "Je n'arrive pas à lire ce fichier : remplis les champs à la main."
      return
    }
    if (!organization) organization = fields.organization ?? ''
    if (!amount && fields.amountCents !== undefined) amount = formatAmountInput(fields.amountCents)
    if (!date) date = fields.date ?? ''
    if (fields.kind) kind = fields.kind
    number = fields.number ?? number
    const found = [fields.organization, fields.amountCents, fields.date, fields.kind].some(
      (value) => value !== undefined,
    )
    readStatus = found
      ? "J'ai prérempli ce que j'ai lu sur ton reçu : vérifie avant d'enregistrer."
      : "Je n'ai rien trouvé à lire dans ce fichier : remplis les champs à la main."
  }

  async function save(event: SubmitEvent) {
    event.preventDefault()
    const amountCents = parseEuros(amount)
    if (amountCents === undefined) {
      amountError = 'Indique un montant en euros, par exemple 50 ou 12,50.'
      return
    }
    const newFile = files?.[0]
    try {
      await onsave({
        id,
        organization: organization.trim(),
        amountCents,
        date,
        kind,
        number,
        updatedAt: new Date().toISOString(),
        file: newFile ? await toStoredFile(newFile) : initial?.file,
      })
    } catch {
      // Full storage, or a browser that refuses to keep data (some private modes): say it, never fail silently.
      saveError =
        "Ton reçu n'a pas pu être enregistré sur cet appareil. Vérifie qu'il reste de la place, ou essaie hors navigation privée."
    }
  }
</script>

<form class="mt-6 grid gap-5" onsubmit={save}>
  <div class="grid gap-2">
    <Label for="file">Ton reçu : photo, PDF ou capture</Label>
    <!-- Online, receipts are not sent with the return, but the tax office may ask for them (art. 200, 5 of the CGI;
         BOI-IR-RICI-250-30): the file is optional here, keeping the receipt is not. -->
    <p id="file-hint" class="text-sm text-muted-foreground">
      Facultatif : tu peux enregistrer ton don sans fichier. Garde quand même le reçu fiscal que l'organisme t'a envoyé,
      sur papier ou par mail : c'est lui qu'on peut te demander en cas de contrôle. S'il te manque, demande-le-lui.
    </p>
    <div
      role="group"
      aria-label="Dépôt du reçu"
      class="grid gap-3 border-2 border-dashed border-foreground bg-card p-4"
      class:border-primary={dragging}
      class:bg-accent={dragging}
      ondragover={(event) => {
        event.preventDefault()
        dragging = true
      }}
      ondragleave={() => (dragging = false)}
      ondrop={drop}
    >
      <p class="hidden font-mono text-xs text-muted-foreground uppercase pointer-fine:block">
        Glisse ton fichier ici, ou choisis-le :
      </p>
      <Input
        id="file"
        type="file"
        accept="image/*,application/pdf"
        aria-describedby="file-hint file-current read-status"
        bind:files
        onchange={() => void read()}
      />
      <!-- On a phone, straight to the camera; the field above keeps the keyboard path. -->
      <Button type="button" variant="outline" class="pointer-fine:hidden" onclick={() => camera?.click()}>
        Prendre une photo
      </Button>
      <input
        bind:this={camera}
        type="file"
        accept="image/*"
        capture="environment"
        class="hidden"
        tabindex="-1"
        aria-hidden="true"
        bind:files
        onchange={() => void read()}
      />
    </div>
    <p id="read-status" class="text-sm" role="status">{readStatus}</p>
    {#if initial?.file}
      <p id="file-current" class="text-sm text-muted-foreground">
        {`Fichier actuel : ${initial.file.name}. Choisis-en un autre pour le remplacer.`}
      </p>
      <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- a blob: URL, not a route of the app -->
      <a class="text-sm underline underline-offset-4" href={fileUrl} target="_blank" rel="noopener noreferrer">
        Ouvrir ton reçu
      </a>
    {/if}
  </div>
  <div class="grid gap-2">
    <Label for="organization">Organisme</Label>
    <Input id="organization" required autocomplete="off" bind:value={organization} />
  </div>
  <div class="grid gap-2">
    <Label for="amount">Montant du don, en euros</Label>
    <Input
      id="amount"
      required
      inputmode="decimal"
      aria-invalid={amountError !== ''}
      aria-describedby="amount-error"
      bind:value={amount}
    />
    <p id="amount-error" class="text-sm text-destructive" role="alert">{amountError}</p>
  </div>
  <div class="grid gap-2">
    <Label for="date">Date du don</Label>
    <Input id="date" type="date" required max={today()} bind:value={date} />
  </div>
  <fieldset class="grid gap-3">
    <legend class="mb-2 font-mono text-xs font-extrabold tracking-wider uppercase">
      Type d'organisme (écrit sur le reçu)
    </legend>
    {#each KINDS as option (option.kind)}
      <div class="flex gap-3 border-2 border-foreground bg-card p-3 has-checked:bg-accent">
        <input
          id={option.kind}
          type="radio"
          name="kind"
          value={option.kind}
          aria-describedby={`${option.kind}-hint`}
          checked={kind === option.kind}
          onchange={() => (kind = option.kind)}
        />
        <div>
          <label for={option.kind} class="block font-mono text-sm font-extrabold uppercase">{option.label}</label>
          <p id={`${option.kind}-hint`} class="text-sm text-muted-foreground">{option.hint}</p>
        </div>
      </div>
    {/each}
  </fieldset>
  <p class="text-sm text-destructive" role="alert">{saveError}</p>
  <Button type="submit" size="lg">Enregistrer</Button>
  <Button href={resolve('/')} variant="ghost">Annuler</Button>
</form>
