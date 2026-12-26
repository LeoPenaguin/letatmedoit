<script lang="ts">
  import { OUR_SERVER } from '#lib/hosting.ts'

  // Native <details>: open and closed by keyboard, read by screen readers, and readable without JavaScript, which the
  // Accordion of the theme needs. The answers promise only what exists or is marked « bientôt ».
  const QUESTIONS = [
    {
      question: "Mon Mac refuse d'ouvrir l'appli.",
      answer:
        "C'est normal la première fois : l'appli n'est pas encore vérifiée par Apple. Glisse-la dans « Applications » et ouvre-la une fois. Va ensuite dans « Réglages Système », puis « Confidentialité et sécurité ». Tout en bas, clique sur « Ouvrir quand même ».",
    },
    {
      question: 'Je ne sais pas quoi choisir.',
      answer:
        "Commence sur ton appareil : c'est gratuit et sans compte. Pense à exporter tes reçus de temps en temps, depuis les réglages de l'appli.",
    },
    {
      question: "C'est quoi, « mon propre serveur » ?",
      answer:
        'Une machine à toi, toujours allumée, comme un NAS. Tes reçus y sont gardés, et tous tes appareils les retrouvent. Ce choix arrive bientôt.',
    },
    {
      question: 'Pourquoi faire payer ?',
      answer: `Garder tes reçus sur notre serveur nous coûte de l'argent. Sur ton appareil, l'appli reste gratuite. Le prix « ${OUR_SERVER} » n'est pas encore fixé.`,
    },
    {
      question: "Et si j'oublie mon mot de passe ?",
      answer: `Sur ton appareil, il n'y a pas de mot de passe. « ${OUR_SERVER} », qui arrive bientôt, t'enverra un lien par e-mail, puis tes appareils renverront tes reçus.`,
    },
    {
      question: "L'État me verse vraiment de l'argent ?",
      answer:
        "Non, pas directement : tes dons baissent l'impôt que tu paies. Si tu ne paies pas d'impôt sur le revenu, cette baisse n'est pas remboursée.",
    },
  ]
</script>

<section id="questions" class="flex scroll-mt-8 flex-col gap-8" aria-labelledby="questions-titre">
  <h2 id="questions-titre" class="text-[32px] font-semibold">Tes questions</h2>
  <div class="border-border flex flex-col border-t">
    {#each QUESTIONS as { question, answer } (question)}
      <details class="group border-border border-b">
        <summary
          class="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-[19px] font-medium [&::-webkit-details-marker]:hidden"
        >
          {question}
          <span
            aria-hidden="true"
            class="text-primary text-[24px] transition-transform group-open:rotate-45 motion-reduce:transition-none"
          >
            +
          </span>
        </summary>
        <p class="pb-5">{answer}</p>
      </details>
    {/each}
  </div>
</section>
