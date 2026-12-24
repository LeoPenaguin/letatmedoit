// The three places to keep receipts, with the same questions for each, so they compare at a glance.
// Only « Sur ton appareil » exists today: the others say « Bientôt » and promise nothing more.

// H3: the name of the offer on our server, kept here only.
export const OUR_SERVER = 'Chez nous'

export const QUESTIONS = [
  { key: 'price', label: 'Prix' },
  { key: 'devices', label: 'Plusieurs appareils ?' },
  { key: 'readers', label: 'Qui peut lire tes reçus ?' },
  { key: 'lost', label: 'Si tu perds ton appareil ?' },
  { key: 'account', label: 'Un compte à créer ?' },
  { key: 'forYou', label: 'Pour toi si…' },
] as const

type Answers = Record<(typeof QUESTIONS)[number]['key'], string>

export const HOSTINGS: {
  id: string
  title: string
  summary: string
  soon: boolean
  icon: 'laptop' | 'server' | 'cloud'
  answers: Answers
}[] = [
  {
    id: 'device',
    title: 'Sur ton appareil',
    summary: 'Tes reçus restent dans ton ordinateur ou ton téléphone.',
    soon: false,
    icon: 'laptop',
    answers: {
      price: 'Gratuit, sans limite',
      devices: 'Non, un seul',
      readers: 'Toi, et qui utilise ton appareil',
      lost: 'Perdus, sauf si tu les as exportés',
      account: 'Non',
      forYou: 'Tu veux commencer simplement',
    },
  },
  {
    id: 'own-server',
    title: 'Sur ton propre serveur',
    summary: 'Tes reçus vont sur une machine à toi.',
    soon: true,
    icon: 'server',
    answers: {
      price: 'Gratuit, synchro sans limite',
      devices: 'Oui',
      readers: 'Toi uniquement',
      lost: 'Tu les retrouves, si ta machine fonctionne encore',
      account: 'Oui, sur ta machine',
      forYou: 'Tu as une machine toujours allumée, comme un NAS',
    },
  },
  {
    id: 'our-server',
    title: OUR_SERVER,
    summary: 'On garde tes reçus sur notre serveur.',
    soon: true,
    icon: 'cloud',
    answers: {
      // H2: no price online until it is validated.
      price: 'Pas encore fixé',
      devices: 'Oui',
      readers: 'Toi uniquement, pas même nous',
      lost: 'Tu les retrouves avec ton mot de passe',
      account: 'Oui, un e-mail et un mot de passe',
      forYou: "Tu veux tes reçus partout, sans t'en occuper",
    },
  },
]
