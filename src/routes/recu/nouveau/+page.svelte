<script lang="ts">
  import { goto } from '$app/navigation'
  import { resolve } from '$app/paths'
  import { Button } from '#lib/components/ui/button/index.ts'
  import { Input } from '#lib/components/ui/input/index.ts'
  import { Label } from '#lib/components/ui/label/index.ts'
  import { parseEuros, today } from '#lib/format.ts'
  import { saveReceipt, toStoredFile } from '#lib/receipts/store.ts'
  import type { DonationKind } from '#lib/tax/types.ts'

  const KINDS: { kind: DonationKind; label: string; hint: string }[] = [
    { kind: 'generalInterest', label: 'Intérêt général (66 %)', hint: 'La plupart des associations et fondations.' },
    {
      kind: 'personsInNeed',
      label: 'Aide aux personnes en difficulté (75 %)',
      hint: 'Repas, soins ou logement gratuits : Restos du cœur, Secours populaire…',
    },
  ]

  let files = $state<FileList>()
  let organization = $state('')
  let amount = $state('')
  let date = $state('')
  let kind = $state<DonationKind>('generalInterest')
  let amountError = $state('')
  let saveError = $state('')

  async function save(event: SubmitEvent) {
    event.preventDefault()
    const amountCents = parseEuros(amount)
    if (amountCents === undefined) {
      amountError = 'Indique un montant en euros, par exemple 50 ou 12,50.'
      return
    }
    const file = files?.[0]
    try {
      await saveReceipt({
        id: crypto.randomUUID(),
        organization: organization.trim(),
        amountCents,
        date,
        kind,
        file: file && (await toStoredFile(file)),
      })
    } catch {
      // Full storage, or a browser that refuses to keep data (some private modes): say it, never fail silently.
      saveError =
        "Ton reçu n'a pas pu être enregistré sur cet appareil. Vérifie qu'il reste de la place, ou essaie hors navigation privée."
      return
    }
    await goto(resolve('/'))
  }
</script>

<svelte:head>
  <title>Ajoute un reçu · L'État me doit</title>
</svelte:head>

<h1 class="text-3xl font-bold">Ajoute un reçu</h1>
<form class="mt-6 grid gap-5" onsubmit={save}>
  <div class="grid gap-2">
    <Label for="file">Ton reçu : photo, PDF ou capture</Label>
    <Input id="file" type="file" accept="image/*,application/pdf" bind:files />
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
    <legend class="mb-2 text-sm font-medium">Type d'organisme (écrit sur le reçu)</legend>
    {#each KINDS as option (option.kind)}
      <div class="flex gap-3 rounded-lg border p-3">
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
          <label for={option.kind} class="block font-medium">{option.label}</label>
          <p id={`${option.kind}-hint`} class="text-sm text-muted-foreground">{option.hint}</p>
        </div>
      </div>
    {/each}
  </fieldset>
  <p class="text-sm text-destructive" role="alert">{saveError}</p>
  <Button type="submit" size="lg">Enregistrer</Button>
  <Button href={resolve('/')} variant="ghost">Annuler</Button>
</form>
