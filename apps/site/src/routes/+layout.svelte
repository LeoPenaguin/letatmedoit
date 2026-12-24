<script lang="ts">
  import '@letatmedoit/ui/theme.css'
  import { ModeWatcher } from 'mode-watcher'
  import type { Snippet } from 'svelte'

  let { children }: { children: Snippet } = $props()

  // The short menu of the showcase, one entry per part of the page.
  // The short menu of the showcase, one entry per part of the page.
  const MENU: { href: string; label: string }[] = [
    { href: '#ou-vont-tes-recus', label: 'Où vont tes reçus' },
    { href: '#telecharger', label: 'Télécharger' },
    { href: '#code-ouvert', label: 'Code ouvert' },
    { href: '#questions', label: 'Questions' },
  ]
</script>

<!-- Follows the device's light or dark mode; without JavaScript, the page stays light. -->
<ModeWatcher />

<a
  href="#contenu"
  class="bg-primary text-primary-foreground sr-only rounded-lg px-4 py-3 focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50"
>
  Aller au contenu
</a>

<header class="border-border border-b">
  <div class="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-6 py-4">
    <a href="#contenu" class="flex items-center gap-3 text-[21px] font-semibold">
      <!-- The app's own icon, the same as in the Dock; decorative, the name follows. -->
      <img src="/favicon.png" width="40" height="40" alt="" class="rounded-[9px]" />
      L'État me doit
    </a>
    <nav aria-label="Menu">
      <ul class="flex flex-wrap gap-x-6 gap-y-2">
        {#each MENU as { href, label } (href)}
          <li><a {href} class="underline-offset-4 hover:underline">{label}</a></li>
        {/each}
      </ul>
    </nav>
  </div>
</header>

<main id="contenu" tabindex="-1" class="mx-auto flex max-w-5xl flex-col gap-24 px-6 py-16">
  {@render children()}
</main>

<footer class="border-border border-t">
  <div class="text-muted-foreground mx-auto flex max-w-5xl flex-wrap gap-x-6 gap-y-2 px-6 py-8">
    <p>L'État me doit est un logiciel libre, sous licence AGPL-3.0.</p>
    <a href="https://github.com/LeoPenaguin/letatmedoit" class="underline underline-offset-4">Code source</a>
  </div>
</footer>
