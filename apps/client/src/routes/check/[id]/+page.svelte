<script lang="ts">
  import * as AlertDialog from '@letatmedoit/ui/components/ui/alert-dialog/index.ts'
  import { Button } from '@letatmedoit/ui/components/ui/button/index.ts'
  import { Checkbox } from '@letatmedoit/ui/components/ui/checkbox/index.ts'
  import * as Field from '@letatmedoit/ui/components/ui/field/index.ts'
  import { Input } from '@letatmedoit/ui/components/ui/input/index.ts'
  import * as RadioGroup from '@letatmedoit/ui/components/ui/radio-group/index.ts'
  import { tick } from 'svelte'
  import { toast } from 'svelte-sonner'
  import { goto } from '$app/navigation'
  import { resolve } from '$app/paths'
  import { page } from '$app/state'
  import ReceiptPreview from '#lib/components/ReceiptPreview.svelte'
  import { ANSWERS, type CheckForm, checkForm, type FormErrors, toForm } from '#lib/receipts/checkForm.ts'
  import { charityMessage } from '#lib/receipts/charityMessage.ts'
  import { copyIfOn } from '#lib/receipts/visibleCopy.ts'
  import { receiptStore } from '#lib/storage/index.ts'
  import type { Shelf, StoredReceipt } from '#lib/storage/receiptStore.ts'

  // A draft to check, or a receipt already kept, to correct: the same form for both.
  let draft: StoredReceipt | undefined = $state()
  let shelf = $state<Exclude<Shelf, 'trash'>>('drafts')
  let original: Uint8Array | undefined = $state()
  let form: CheckForm = $state({ organization: '', amount: '', date: '', answer: '', european: false })
  let errors: FormErrors = $state({})
  let failure = $state('')
  let formElement: HTMLFormElement | undefined = $state()
  let missing = $state(false)

  $effect(() => {
    const id = page.params.id
    void (async () => {
      try {
        const isIt = (stored: StoredReceipt) => stored.id === id
        const waiting = (await receiptStore.list('drafts')).receipts.find(isIt)
        const found = waiting ?? (await receiptStore.list('receipts')).receipts.find(isIt)
        missing = !found
        if (!found) return
        shelf = waiting ? 'drafts' : 'receipts'
        draft = found
        form = toForm(found)
        original = await receiptStore.original(shelf, found)
      } catch (error) {
        failure = `Le reçu n'a pas pu être ouvert : ${String(error)}`
      }
    })()
  })

  const kept = $derived(shelf === 'receipts')
  const title = $derived(kept ? 'Corriger un reçu' : 'Vérifier un reçu')
  const clue = $derived(draft?.reading?.kind?.clue)
  const message = $derived(draft && form.answer === 'unknown' ? charityMessage(form, draft) : '')

  // The next draft to check, or the list of donations when none is left.
  async function next() {
    if (shelf === 'receipts') return goto(resolve('/'))
    const { receipts } = await receiptStore.list('drafts')
    const other = receipts.find((stored) => stored.id !== draft?.id)
    await goto(other ? resolve('/check/[id]', { id: other.id }) : resolve('/'))
  }

  async function save(event: SubmitEvent) {
    event.preventDefault()
    if (!draft) return
    const result = checkForm(form, draft)
    if ('errors' in result) {
      errors = result.errors
      // Straight to the first field to correct, whose message is read with it.
      await tick()
      formElement?.querySelector<HTMLElement>('[data-invalid] :is(input, [role="radio"])')?.focus()
      return
    }
    errors = {}
    const { id, ...fields } = result.receipt
    try {
      // Saved as a draft first, then moved: a cut in between leaves a complete draft, never half a receipt.
      await receiptStore.save(shelf, { ...draft, fields })
      if (shelf === 'drafts') await receiptStore.move(id, 'drafts', 'receipts')
      await copyIfOn([id])
      await next()
    } catch (error) {
      failure = `Le reçu n'a pas été enregistré : ${String(error)}`
    }
  }

  async function throwAway() {
    if (!draft) return
    const { id } = draft
    const from = shelf
    try {
      await receiptStore.move(id, from, 'trash')
      toast(`${kept ? 'Reçu supprimé' : 'Brouillon jeté'}. Il attend dans la corbeille, dans les réglages.`, {
        action: {
          label: 'Récupérer',
          onClick: () =>
            void receiptStore.move(id, 'trash', from).then(async () => goto(resolve('/check/[id]', { id }))),
        },
      })
      await next()
    } catch (error) {
      failure = `Le reçu n'a pas pu être jeté : ${String(error)}`
    }
  }
</script>

<svelte:head>
  <title>{title}</title>
</svelte:head>

<div class="flex flex-col gap-6">
  <h1 class="text-[32px] font-semibold">{title}</h1>
  {#if failure}
    <p class="text-destructive" role="alert">{failure}</p>
  {/if}
  {#if missing}
    <p>Ce reçu n'existe plus. <a class="underline" href={resolve('/')}>Retour à mes dons</a></p>
  {:else if draft}
    <p>
      {kept
        ? 'Change ce qui est faux, puis enregistre.'
        : "J'ai rempli ce que j'ai lu. Corrige si besoin, puis enregistre."}
    </p>
    {#if kept}
      <!-- How it was read no longer matters: the person has checked it. -->
    {:else if draft.reading?.outcome === 'failed'}
      <p role="status">La lecture du fichier a échoué. Remplis le reçu à la main.</p>
    {:else if draft.reading?.outcome === 'nothingRead'}
      <p role="status">Je n'ai rien pu lire sur ce fichier. Remplis le reçu à la main.</p>
    {/if}
    {#if original && draft.originalExtension}
      <ReceiptPreview bytes={original} extension={draft.originalExtension} />
    {/if}

    <form bind:this={formElement} onsubmit={save} novalidate class="flex flex-col gap-6">
      <Field.Group>
        <Field.Field data-invalid={errors.organization ? true : undefined}>
          <Field.Label for="organization">Organisme</Field.Label>
          <Input
            id="organization"
            bind:value={form.organization}
            aria-invalid={errors.organization ? true : undefined}
            aria-describedby="organization-error"
          />
          <Field.Error id="organization-error">{errors.organization}</Field.Error>
        </Field.Field>
        <Field.Field data-invalid={errors.amount ? true : undefined}>
          <Field.Label for="amount">Montant du don, en euros</Field.Label>
          <Input
            id="amount"
            inputmode="decimal"
            bind:value={form.amount}
            aria-invalid={errors.amount ? true : undefined}
            aria-describedby="amount-error"
          />
          <Field.Error id="amount-error">{errors.amount}</Field.Error>
        </Field.Field>
        <Field.Field data-invalid={errors.date ? true : undefined}>
          <Field.Label for="date">Date du don</Field.Label>
          <Input
            id="date"
            type="date"
            bind:value={form.date}
            aria-invalid={errors.date ? true : undefined}
            aria-describedby="date-error"
          />
          <Field.Error id="date-error">{errors.date}</Field.Error>
        </Field.Field>
        <Field.Set data-invalid={errors.answer ? true : undefined}>
          <Field.Legend id="answer-legend">Que fait surtout cette association ?</Field.Legend>
          {#if clue && !kept}
            <Field.Description>
              {`J'ai choisi d'après cette ligne du reçu : « ${clue} ». Corrige si besoin.`}
            </Field.Description>
          {/if}
          <RadioGroup.Root bind:value={form.answer} aria-labelledby="answer-legend" aria-describedby="answer-error">
            {#each ANSWERS as answer (answer.value)}
              <Field.Field orientation="horizontal">
                <RadioGroup.Item value={answer.value} id={`answer-${answer.value}`} />
                <Field.Label for={`answer-${answer.value}`}>{answer.label}</Field.Label>
              </Field.Field>
            {/each}
          </RadioGroup.Root>
          <Field.Error id="answer-error">{errors.answer}</Field.Error>
        </Field.Set>
        {#if message}
          <div class="bg-card flex flex-col gap-3 rounded-lg p-4">
            <p>
              Je compte ce don au taux le plus prudent, à confirmer. Seule l'association sait si tu as droit à plus. Tu
              peux lui écrire :
            </p>
            <blockquote class="border-border border-l-2 pl-3">{message}</blockquote>
            <div>
              <Button
                variant="outline"
                type="button"
                onclick={() => void navigator.clipboard.writeText(message).then(() => toast('Message copié.'))}
              >
                Copier le message
              </Button>
            </div>
          </div>
        {/if}
        <Field.Field orientation="horizontal">
          <Checkbox id="european" bind:checked={form.european} />
          <Field.Label for="european">Établi dans un autre pays européen</Field.Label>
        </Field.Field>
      </Field.Group>

      <div class="flex flex-wrap gap-3">
        <Button size="lg" type="submit">Enregistrer</Button>
        <Button size="lg" variant="outline" type="button" onclick={() => globalThis.history.back()}>Annuler</Button>
        <AlertDialog.Root>
          <AlertDialog.Trigger>
            {#snippet child({ props })}
              <Button size="lg" variant="destructive" {...props}>
                {kept ? 'Supprimer ce reçu' : 'Jeter ce brouillon'}
              </Button>
            {/snippet}
          </AlertDialog.Trigger>
          <AlertDialog.Content>
            <AlertDialog.Header>
              <AlertDialog.Title>{kept ? 'Supprimer ce reçu ?' : 'Jeter ce brouillon ?'}</AlertDialog.Title>
              <AlertDialog.Description>
                Il ira dans la corbeille, avec son fichier. Tu pourras le récupérer dans les réglages.
              </AlertDialog.Description>
            </AlertDialog.Header>
            <AlertDialog.Footer>
              <AlertDialog.Cancel>Annuler</AlertDialog.Cancel>
              <AlertDialog.Action onclick={throwAway}>{kept ? 'Supprimer' : 'Jeter'}</AlertDialog.Action>
            </AlertDialog.Footer>
          </AlertDialog.Content>
        </AlertDialog.Root>
      </div>
    </form>
  {/if}
</div>
