<script lang="ts">
  import Icon from '@letatmedoit/ui/components/icon/Icon.svelte'
  import { Button } from '@letatmedoit/ui/components/ui/button/index.ts'
  import { today } from '@letatmedoit/core/format/format.ts'
  import type { YearSummary } from '@letatmedoit/core/tax/years.ts'
  import { toast } from 'svelte-sonner'
  import { openCalendar } from '#lib/platform/openLink.ts'
  import { calendarFile, deadlinesOf } from '#lib/receipts/calendar.ts'

  type Props = { years: YearSummary[]; name: string; label: string; hasIcon?: boolean }
  let { years, name, label, hasIcon = false }: Props = $props()

  const deadlines = $derived(years.flatMap((year) => deadlinesOf(year, today())))

  async function remind() {
    try {
      await openCalendar(name, calendarFile(deadlines, today()))
    } catch (error) {
      toast(`Calendrier n'a pas pu s'ouvrir : ${String(error)}`)
    }
  }
</script>

{#if deadlines.length > 0}
  <Button size="control" variant="outline" onclick={remind}>
    {#if hasIcon}<Icon name="calendar-bold-duotone" />{/if}{label}
  </Button>
{/if}
