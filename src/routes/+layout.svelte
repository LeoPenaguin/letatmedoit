<script lang="ts">
  import './layout.css'
  import type { LayoutProps } from './$types'

  let { children }: LayoutProps = $props()

  // AGPL, section 13: whoever uses the app over the network is offered its source.
  const SOURCE_URL = 'https://github.com/LeoPenaguin/letatmedoit'
</script>

<div
  class="mx-auto flex min-h-dvh max-w-xl flex-col pt-[max(env(safe-area-inset-top),2rem)] pr-[max(env(safe-area-inset-right),1.5rem)] pb-[max(env(safe-area-inset-bottom),2rem)] pl-[max(env(safe-area-inset-left),1.5rem)]"
>
  <main class="flex-1">
    {@render children()}
  </main>
  <footer class="mt-10 text-sm text-muted-foreground">
    <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- an outside address, not a route of the app -->
    Logiciel libre (AGPL) : <a class="underline underline-offset-4" href={SOURCE_URL}>lis son code source</a>.
  </footer>
</div>
