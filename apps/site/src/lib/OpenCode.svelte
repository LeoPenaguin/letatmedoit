<script lang="ts">
  import { Button } from '@letatmedoit/ui/components/ui/button/index.ts'
  import { REPOSITORY } from '#lib/download.ts'
</script>

<section id="code-ouvert" class="flex scroll-mt-8 flex-col gap-8" aria-labelledby="code-ouvert-titre">
  <div class="flex flex-col gap-3">
    <h2 id="code-ouvert-titre" class="text-[32px] font-semibold">Tu n'as pas à nous croire sur parole</h2>
    <p class="text-[19px]">
      L'État me doit est open source : le code de l'appli, c'est-à-dire sa recette, est public. Tout le monde peut la
      lire, la vérifier et l'améliorer.
    </p>
    <div>
      <Button size="lg" variant="outline" href={REPOSITORY}>Voir le code sur GitHub</Button>
    </div>
  </div>
  <ul class="grid gap-6 md:grid-cols-3">
    <li class="bg-card flex flex-col gap-2 rounded-lg p-6">
      <h3 class="text-[21px] font-semibold">Nos promesses se vérifient.</h3>
      <p>On dit que tes reçus restent sur ton appareil. Le code permet à des spécialistes de le contrôler.</p>
    </li>
    <li class="bg-card flex flex-col gap-2 rounded-lg p-6">
      <h3 class="text-[21px] font-semibold">L'appli ne dépend pas que de nous.</h3>
      <p>Si on s'arrête un jour, d'autres personnes ont le droit de la reprendre.</p>
    </li>
    <li class="bg-card flex flex-col gap-2 rounded-lg p-6">
      <h3 class="text-[21px] font-semibold">Tu peux aider, même sans coder.</h3>
      <p>Signale une erreur, propose une idée ou corrige un texte.</p>
      <a
        href="https://github.com/LeoPenaguin/letatmedoit/blob/main/CONTRIBUTING.md"
        class="underline underline-offset-4"
      >
        Lire le guide de contribution
      </a>
    </li>
  </ul>
</section>
