<script lang="ts">
  import './layout.css'
  import { resolve } from '$app/paths'
  import CircleUser from '@lucide/svelte/icons/circle-user'
  import { Button } from '#lib/components/ui/button/index.ts'
  import { authClient } from '#lib/account/client.ts'
  import type { LayoutProps } from './$types'

  let { children }: LayoutProps = $props()

  // Follows sign-ins and sign-outs by itself: the bar always says who is signed in.
  const session = authClient.useSession()

  // AGPL, section 13: whoever uses the app over the network is offered its source.
  const SOURCE_URL = 'https://github.com/LeoPenaguin/letatmedoit'
</script>

<div
  class="mx-auto flex min-h-dvh max-w-xl flex-col pt-[max(env(safe-area-inset-top),1rem)] pr-[max(env(safe-area-inset-right),1.5rem)] pb-[max(env(safe-area-inset-bottom),2rem)] pl-[max(env(safe-area-inset-left),1.5rem)]"
>
  <header class="mb-8 flex print:hidden min-h-12 items-center justify-between gap-4">
    <a href={resolve('/')} class="flex items-center gap-2 font-semibold">
      <img src="/icon.svg" alt="" class="size-8" />
      L'État me doit
    </a>
    {#if $session.data}
      <a
        href={resolve('/compte')}
        class="flex min-w-0 items-center gap-2 rounded-full bg-secondary px-3 py-1.5 text-sm text-secondary-foreground"
      >
        <CircleUser class="size-4 shrink-0" aria-hidden="true" />
        <span class="sr-only">Mon compte :</span>
        <span class="truncate">{$session.data.user.email}</span>
      </a>
    {:else if !$session.isPending}
      <Button href={resolve('/compte/connexion')} variant="outline" size="sm">Me connecter</Button>
    {/if}
  </header>
  <main class="flex-1">
    {@render children()}
  </main>
  <footer class="mt-10 text-sm text-muted-foreground print:hidden">
    <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- an outside address, not a route of the app -->
    Logiciel libre (AGPL) : <a class="underline underline-offset-4" href={SOURCE_URL}>lis son code source</a>.
  </footer>
</div>
