<script lang="ts">
  import * as AlertDialog from '@letatmedoit/ui/components/ui/alert-dialog/index.ts'
  import { answerDuplicate, reading } from '#lib/reading.svelte.ts'
  import { describe } from '#lib/receipts/describe.ts'

  const duplicate = $derived(reading.duplicates.at(0))
</script>

<AlertDialog.Root open={duplicate !== undefined}>
  <AlertDialog.Content>
    <AlertDialog.Header>
      <AlertDialog.Title>Vous avez peut-être déjà ce reçu</AlertDialog.Title>
      <AlertDialog.Description>
        {`« ${duplicate?.draft.originalName ?? ''} » ressemble à un reçu déjà gardé : ${duplicate ? describe(duplicate.kept) : ''}.`}
      </AlertDialog.Description>
    </AlertDialog.Header>
    <AlertDialog.Footer>
      <AlertDialog.Cancel onclick={() => answerDuplicate(true)}>Garder les deux</AlertDialog.Cancel>
      <AlertDialog.Action onclick={() => answerDuplicate(false)}>Jeter le nouveau</AlertDialog.Action>
    </AlertDialog.Footer>
  </AlertDialog.Content>
</AlertDialog.Root>
