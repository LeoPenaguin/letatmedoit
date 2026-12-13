<script lang="ts">
  import './layout.css'
  import type { LayoutProps } from './$types'

  let { children }: LayoutProps = $props()
</script>

<main
  class="mx-auto min-h-dvh max-w-xl pt-[max(env(safe-area-inset-top),2rem)] pr-[max(env(safe-area-inset-right),1.5rem)] pb-[max(env(safe-area-inset-bottom),2rem)] pl-[max(env(safe-area-inset-left),1.5rem)]"
>
  {@render children()}
</main>
