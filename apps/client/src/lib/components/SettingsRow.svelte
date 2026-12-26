<script lang="ts">
  import type { Snippet } from 'svelte'

  // One subject of the settings: its name and what it is for, then what can be done.
  let { id, title, text, children }: { id: string; title: string; text: string; children: Snippet } = $props()
</script>

<section aria-labelledby={id} class="border-border grid gap-x-10 gap-y-3 border-t py-6 @2xl:grid-cols-[18rem_1fr]">
  <div>
    <h2 {id} class="font-semibold">{title}</h2>
    <p class="text-muted-foreground mt-1 text-xs">{text}</p>
  </div>
  <div class="flex min-w-0 flex-col gap-3">{@render children()}</div>
</section>
