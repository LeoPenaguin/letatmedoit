<script lang="ts">
  import './layout.css'
  import { resolve } from '$app/paths'
  import CircleUser from '@lucide/svelte/icons/circle-user'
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
  <header class="mb-6 flex min-h-12 items-stretch print:hidden">
    <a
      href={resolve('/')}
      class="flex flex-1 items-center gap-2 border-2 border-foreground px-3 py-2 font-mono text-sm font-extrabold uppercase hover:bg-card"
    >
      <span aria-hidden="true" class="bg-primary px-1.5 text-primary-foreground">€</span>
      L'État me doit
    </a>
    {#if $session.data}
      <a
        href={resolve('/compte')}
        class="flex max-w-[50%] min-w-0 items-center gap-2 border-2 border-l-0 border-foreground px-3 font-mono text-xs font-bold text-primary hover:bg-accent hover:text-accent-foreground"
      >
        <CircleUser class="size-4 shrink-0" aria-hidden="true" />
        <span class="sr-only">Mon compte :</span>
        <span class="truncate">{$session.data.user.email}</span>
      </a>
    {:else if !$session.isPending}
      <a
        href={resolve('/compte/connexion')}
        class="flex items-center border-2 border-l-0 border-foreground px-3 font-mono text-xs font-bold text-primary uppercase hover:bg-accent hover:text-accent-foreground"
      >
        Me connecter
      </a>
    {/if}
  </header>
  <main class="flex-1">
    {@render children()}
  </main>
  <footer class="mt-12 border-t border-foreground pt-3 font-mono text-xs text-muted-foreground uppercase print:hidden">
    <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- an outside address, not a route of the app -->
    Logiciel libre (AGPL) :
    <a class="text-primary underline underline-offset-4 hover:bg-accent hover:text-accent-foreground" href={SOURCE_URL}>
      lis son code source
    </a>.
  </footer>
</div>
