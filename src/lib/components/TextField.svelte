<script lang="ts">
  import type { HTMLInputAttributes } from 'svelte/elements'
  import { Input } from '#lib/components/ui/input/index.ts'
  import { Label } from '#lib/components/ui/label/index.ts'

  // A labelled input of the account forms; the hint is read with it by screen readers.
  let {
    id,
    label,
    hint,
    type = 'text',
    autocomplete,
    minlength,
    value = $bindable(''),
  }: {
    id: string
    label: string
    hint?: string
    type?: 'email' | 'password' | 'text'
    autocomplete?: HTMLInputAttributes['autocomplete']
    minlength?: number
    value?: string
  } = $props()
</script>

<div class="grid gap-2">
  <Label for={id}>{label}</Label>
  <Input {id} {type} {autocomplete} {minlength} required aria-describedby={hint && `${id}-hint`} bind:value />
  {#if hint}
    <p id={`${id}-hint`} class="text-sm text-muted-foreground">{hint}</p>
  {/if}
</div>
