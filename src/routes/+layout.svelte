<script lang="ts">
  import './layout.css'
  import { resolve } from '$app/paths'
  import { page } from '$app/state'
  import CircleUser from '@lucide/svelte/icons/circle-user'
  import { authClient } from '#lib/account/client.ts'
  import CausesWall from '#lib/components/CausesWall.svelte'
  import type { LayoutProps } from './$types'

  let { children }: LayoutProps = $props()

  // Follows sign-ins and sign-outs by itself: the bar always says who is signed in.
  const session = authClient.useSession()

  // AGPL, section 13: whoever uses the app over the network is offered its source.
  const SOURCE_URL = 'https://github.com/LeoPenaguin/letatmedoit'

  const ACCOUNT_CLASS =
    'flex items-center gap-2 bg-accent px-3 py-2 font-mono text-xs min-[390px]:px-4 font-bold sm:px-5 sm:py-3 sm:text-sm text-accent-foreground uppercase shadow-hard active:translate-x-1 active:translate-y-1 active:shadow-none'
  const ACCOUNT_RADIUS = '16px 22px 14px 20px / 20px 14px 22px 16px'
</script>

<div
  class="mx-auto flex min-h-dvh max-w-xl flex-col pt-[max(env(safe-area-inset-top),1rem)] pr-[max(env(safe-area-inset-right),1.5rem)] pb-[max(env(safe-area-inset-bottom),2rem)] pl-[max(env(safe-area-inset-left),1.5rem)]"
>
  <!-- The bar of the site: a big hand-drawn blue pill, a little tilted, like the tags of the causes wall but louder.
       One line only: on the home screen it is exactly two rows of tags high, so the rows keep their spacing. Inside it,
       two separate things to click: the name of the site, and the account as a yellow tag with a hard shadow. -->
  {#snippet bar()}
    <div
      class="mx-auto flex h-full min-h-16 max-w-xl items-center justify-between gap-2 bg-primary px-3 py-2 sm:gap-3 sm:px-4 text-primary-foreground"
      style:border-radius="30px 18px 34px 16px / 22px 32px 18px 30px"
      style:rotate="-1deg"
    >
      <a
        href={resolve('/')}
        class="flex items-center gap-2 font-display text-xl whitespace-nowrap min-[390px]:text-2xl sm:gap-3 uppercase underline-offset-4 hover:underline sm:text-4xl"
      >
        <span aria-hidden="true" class="bg-accent px-2 text-accent-foreground">€</span>
        L'État me doit
      </a>
      {#if $session.data}
        <a href={resolve('/compte')} class={[ACCOUNT_CLASS, 'min-w-0']} style:border-radius={ACCOUNT_RADIUS}>
          <CircleUser class="size-4 shrink-0" aria-hidden="true" />
          <span class="sr-only">Mon compte :</span>
          <span class="truncate">{$session.data.user.email}</span>
        </a>
      {:else if !$session.isPending}
        <a href={resolve('/compte/connexion')} class={[ACCOUNT_CLASS, 'shrink-0']} style:border-radius={ACCOUNT_RADIUS}>
          Me connecter
        </a>
      {/if}
    </div>
  {/snippet}
  <!-- On the home screen the bar sits in the middle of the causes wall, the whole width of the screen, from its top. -->
  {#if page.url.pathname === '/'}
    <header class="relative left-1/2 -mt-[max(env(safe-area-inset-top),1rem)] mb-6 w-dvw -translate-x-1/2 print:hidden">
      <CausesWall {bar} />
    </header>
  {:else}
    <header class="mb-6 print:hidden">{@render bar()}</header>
  {/if}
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
