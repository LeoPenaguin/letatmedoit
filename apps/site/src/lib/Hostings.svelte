<script lang="ts">
  import { Badge } from '@letatmedoit/ui/components/ui/badge/index.ts'
  import * as Card from '@letatmedoit/ui/components/ui/card/index.ts'
  import Cloud from '@lucide/svelte/icons/cloud'
  import Laptop from '@lucide/svelte/icons/laptop'
  import Server from '@lucide/svelte/icons/server'
  import { HOSTINGS, QUESTIONS } from '#lib/hosting.ts'

  const ICONS = { laptop: Laptop, server: Server, cloud: Cloud }
  const cards = HOSTINGS.map((hosting) => ({ ...hosting, Icon: ICONS[hosting.icon] }))
</script>

<section id="ou-vont-tes-recus" class="flex scroll-mt-8 flex-col gap-8" aria-labelledby="ou-vont-tes-recus-titre">
  <div class="flex flex-col gap-3">
    <h2 id="ou-vont-tes-recus-titre" class="text-[32px] font-semibold">Tu choisis où vont tes reçus</h2>
    <p class="text-[19px]">
      L'appli est la même dans les trois cas. Seul change l'endroit où tes fichiers sont gardés, et tu peux en changer
      quand tu veux.
    </p>
  </div>
  <ul class="grid gap-6 md:grid-cols-3">
    {#each cards as hosting (hosting.id)}
      <li>
        <Card.Root class="h-full">
          <Card.Header class="flex flex-col gap-3">
            <hosting.Icon class="text-primary size-10" aria-hidden="true" />
            <div class="flex flex-wrap items-center gap-2">
              <Card.Title><h3 class="text-[21px] font-semibold">{hosting.title}</h3></Card.Title>
              {#if hosting.soon}
                <Badge variant="secondary">Bientôt</Badge>
              {/if}
            </div>
            <Card.Description>{hosting.summary}</Card.Description>
          </Card.Header>
          <Card.Content>
            <dl class="flex flex-col gap-3">
              {#each QUESTIONS as { key, label } (key)}
                <div>
                  <dt class="text-muted-foreground">{label}</dt>
                  <dd class="font-medium">{hosting.answers[key]}</dd>
                </div>
              {/each}
            </dl>
          </Card.Content>
        </Card.Root>
      </li>
    {/each}
  </ul>
</section>
