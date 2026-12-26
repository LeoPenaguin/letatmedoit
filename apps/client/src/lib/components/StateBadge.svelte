<script lang="ts">
  import Icon from '@letatmedoit/ui/components/icon/Icon.svelte'
  import { Badge } from '@letatmedoit/ui/components/ui/badge/index.ts'

  type Tone = 'neutral' | 'attention' | 'success' | 'reading' | 'provisional'
  let { tone, text }: { tone: Tone; text: string } = $props()

  const LOOKS = {
    neutral: { icon: 'calendar-bold-duotone', style: 'bg-secondary text-secondary-foreground' },
    reading: { icon: 'refresh-bold-duotone', style: 'bg-secondary text-secondary-foreground' },
    provisional: { icon: 'clock-circle-bold-duotone', style: 'bg-secondary text-secondary-foreground' },
    attention: { icon: 'danger-triangle-bold-duotone', style: 'bg-attention-back text-attention' },
    success: { icon: 'check-circle-bold', style: 'bg-success-back text-success' },
  } as const
  const { icon, style } = $derived(LOOKS[tone])
</script>

<Badge class={['h-6 gap-1.25 rounded-sm px-2 [&>svg]:size-3.75!', style]}>
  <Icon name={icon} />{text}
</Badge>
