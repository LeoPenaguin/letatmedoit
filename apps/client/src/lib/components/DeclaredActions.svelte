<script lang="ts">
  import Icon from '@letatmedoit/ui/components/icon/Icon.svelte'
  import { Button } from '@letatmedoit/ui/components/ui/button/index.ts'
  import { today } from '@letatmedoit/core/format/format.ts'
  import { type Declaration, declarationOf } from '@letatmedoit/core/tax/declaration.ts'
  import type { YearSummary } from '@letatmedoit/core/tax/years.ts'
  import { toast } from 'svelte-sonner'
  import { declarationStore } from '#lib/storage/index.ts'

  let { year, declaration, onchange }: { year: YearSummary; declaration?: Declaration; onchange: () => void } = $props()

  const CAN_DECLARE = new Set(['toDeclare', 'correctOnline', 'claimable'])

  // Each change offers its own undo.
  async function change(apply: () => Promise<void>, undo: () => Promise<void>, done: string) {
    try {
      await apply()
      onchange()
      toast(done, { action: { label: 'Annuler', onClick: () => void undo().then(onchange) } })
    } catch (error) {
      toast(`Ce n'est pas enregistré : ${String(error)}`)
    }
  }

  function declare() {
    const declared = declarationOf(year, today())
    if (!declared) return
    void change(
      async () => declarationStore.save(declared),
      async () => declarationStore.remove(year.taxYear),
      `Dons ${String(year.taxYear)} déclarés. Ce que vous avez déclaré est gardé.`,
    )
  }

  function undeclare(previous: Declaration) {
    void change(
      async () => declarationStore.remove(year.taxYear),
      async () => declarationStore.save(previous),
      `Dons ${String(year.taxYear)} remis à déclarer.`,
    )
  }
</script>

{#if declaration}
  <Button size="control" variant="outline" onclick={() => undeclare(declaration)}>
    Finalement, pas encore déclaré
  </Button>
{:else if year.result && CAN_DECLARE.has(year.status)}
  <Button size="control" onclick={declare}>
    <Icon name="check-circle-bold" />{year.status === 'claimable' ? "C'est envoyé" : "J'ai déclaré ces dons"}
  </Button>
{/if}
