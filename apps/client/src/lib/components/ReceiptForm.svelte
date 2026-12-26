<script lang="ts">
  import Icon from '@letatmedoit/ui/components/icon/Icon.svelte'
  import { Button } from '@letatmedoit/ui/components/ui/button/index.ts'
  import { Checkbox } from '@letatmedoit/ui/components/ui/checkbox/index.ts'
  import * as Field from '@letatmedoit/ui/components/ui/field/index.ts'
  import { Input } from '@letatmedoit/ui/components/ui/input/index.ts'
  import * as NativeSelect from '@letatmedoit/ui/components/ui/native-select/index.ts'
  import { formatDateInput, today } from '@letatmedoit/core/format/format.ts'
  import { parseFrenchDate } from '@letatmedoit/core/parsing/parseDate.ts'
  import type { Receipt } from '@letatmedoit/core/receipts/receipt.ts'
  import { type Snippet, tick, untrack } from 'svelte'
  import { toast } from 'svelte-sonner'
  import { charityMessage } from '#lib/receipts/charityMessage.ts'
  import { ANSWERS, checkForm, doubtsOf, type FormErrors, toForm } from '#lib/receipts/checkForm.ts'
  import { estimateOf } from '#lib/receipts/overview.ts'
  import type { StoredReceipt } from '#lib/storage/receiptStore.ts'
  import Estimate from './Estimate.svelte'

  // The same form to check a draft and to correct a kept donation. onsave gets the receipt once every field is right.
  type Props = {
    stored: StoredReceipt
    kept?: boolean
    onsave: (receipt: Receipt) => Promise<void>
    actions: Snippet
  }
  let { stored, kept = false, onsave, actions }: Props = $props()

  // What is typed stays when the lists are read again.
  const form = $state(untrack(() => toForm(stored)))
  let errors: FormErrors = $state({})
  let failure = $state('')
  let formElement: HTMLFormElement | undefined = $state()

  const doubts = $derived(kept ? {} : doubtsOf(form, stored))
  const checked = $derived(checkForm(form, stored))
  const estimate = $derived('receipt' in checked ? estimateOf(checked.receipt, today()) : undefined)
  const message = $derived(form.answer === 'unknown' ? charityMessage(form, stored) : '')
  const detail = $derived(ANSWERS.find(({ value }) => value === form.answer)?.detail)

  async function onsubmit(event: SubmitEvent) {
    event.preventDefault()
    const result = checkForm(form, stored)
    errors = 'errors' in result ? result.errors : {}
    if ('errors' in result) {
      // Straight to the first field to correct, whose message is read with it.
      await tick()
      formElement?.querySelector<HTMLElement>('[data-invalid] :is(input, select)')?.focus()
      return
    }
    try {
      await onsave(result.receipt)
    } catch (error) {
      failure = `Le don n'a pas été enregistré : ${String(error)}`
    }
  }

  // « 5 mars 25 » becomes « 05/03/2025 »: what was understood is seen before saving.
  function writeDate() {
    const date = parseFrenchDate(form.date)
    if (date) form.date = formatDateInput(date)
  }

  async function copy() {
    await navigator.clipboard.writeText(message)
    toast('Message copié.')
  }

  const describedBy = (field: keyof FormErrors) => `${field}-doubt ${field}-error`
  const lookOf = (field: keyof FormErrors) => (doubts[field] && !errors[field] ? 'border-attention' : '')
</script>

{#snippet notes(field: keyof FormErrors)}
  <div id={`${field}-doubt`} class="empty:hidden">
    {#if doubts[field] && !errors[field]}
      <p class="text-attention flex items-center gap-1.5 text-xs">
        <Icon name="danger-triangle-bold-duotone" class="size-3.75" />{doubts[field]}
      </p>
    {/if}
  </div>
  <Field.Error id={`${field}-error`} class="empty:hidden">{errors[field] ?? ''}</Field.Error>
{/snippet}

<form bind:this={formElement} {onsubmit} novalidate class="flex flex-col gap-4">
  {#if failure}
    <p class="text-destructive" role="alert">{failure}</p>
  {/if}
  {#if !kept && stored.reading?.outcome === 'failed'}
    <p role="status">La lecture du fichier a échoué. Remplissez le don à la main.</p>
  {:else if !kept && stored.reading?.outcome === 'nothingRead'}
    <p role="status">Rien n'a pu être lu sur ce fichier. Remplissez le don à la main.</p>
  {/if}

  <Field.Field class="gap-1.5" data-invalid={errors.organization ? true : undefined}>
    <Field.Label for="organization">Organisme</Field.Label>
    <Input
      id="organization"
      class={lookOf('organization')}
      bind:value={form.organization}
      aria-invalid={errors.organization ? true : undefined}
      aria-describedby={describedBy('organization')}
    />
    {@render notes('organization')}
  </Field.Field>
  <div class="grid gap-x-3 gap-y-4 @2xs:grid-cols-2">
    <Field.Field class="gap-1.5" data-invalid={errors.amount ? true : undefined}>
      <Field.Label for="amount">Montant, en euros</Field.Label>
      <Input
        id="amount"
        inputmode="decimal"
        class={lookOf('amount')}
        bind:value={form.amount}
        aria-invalid={errors.amount ? true : undefined}
        aria-describedby={describedBy('amount')}
      />
      {@render notes('amount')}
    </Field.Field>
    <Field.Field class="gap-1.5" data-invalid={errors.date ? true : undefined}>
      <Field.Label for="date">Date du don</Field.Label>
      <Input
        id="date"
        placeholder="jj/mm/aaaa"
        class={lookOf('date')}
        bind:value={form.date}
        onblur={writeDate}
        aria-invalid={errors.date ? true : undefined}
        aria-describedby={describedBy('date')}
      />
      {@render notes('date')}
    </Field.Field>
  </div>
  <Field.Field class="gap-1.5" data-invalid={errors.answer ? true : undefined}>
    <Field.Label for="answer">Que fait surtout cette association ?</Field.Label>
    <NativeSelect.Root
      id="answer"
      class={['w-full', doubts.answer && !errors.answer && '[&>select]:border-attention']}
      bind:value={form.answer}
      aria-invalid={errors.answer ? true : undefined}
      aria-describedby={`answer-detail ${describedBy('answer')}`}
    >
      {#if form.answer === ''}
        <NativeSelect.Option value="">Choisir…</NativeSelect.Option>
      {/if}
      {#each ANSWERS as { value, label } (value)}
        <NativeSelect.Option {value}>{label}</NativeSelect.Option>
      {/each}
    </NativeSelect.Root>
    <p id="answer-detail" class="text-muted-foreground text-xs empty:hidden">{detail ?? ''}</p>
    {@render notes('answer')}
  </Field.Field>
  {#if message}
    <div class="bg-muted flex flex-col items-start gap-2.5 rounded-lg p-3.5 text-xs">
      <p>
        Ce don est compté au taux le plus prudent. Seule l'association sait si vous avez droit à plus. Vous pouvez lui
        écrire :
      </p>
      <blockquote class="border-input border-l-2 pl-3">{message}</blockquote>
      <Button variant="outline" size="row" onclick={copy}>Copier le message</Button>
    </div>
  {/if}
  <Field.Field orientation="horizontal">
    <Checkbox id="european" bind:checked={form.european} />
    <Field.Label for="european" class="font-normal">Établi dans un autre pays européen</Field.Label>
  </Field.Field>

  {#if estimate}
    <Estimate {estimate} />
  {/if}
  <div class="flex flex-wrap gap-2.5">{@render actions()}</div>
</form>
