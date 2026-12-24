import { expect, test } from 'vitest'
import { findKind } from './findKind.ts'

const kindOf = (text: string) => findKind(text.split('\n'))

// The official model prints every category: an empty box in front of the 75 % one is not a 75 % receipt.
const UNTICKED_LIST = [
  '[X] Association loi 1901',
  '[ ] Organisme sans but lucratif fournissant gratuitement une aide alimentaire ou des soins médicaux à des personnes',
  'en difficultés ou favorisant leur logement',
  "[ ] Organisme établi dans un Etat membre de l'Union européenne autre que la France",
].join('\n')

test('reads no kind from the categories of the official model when the 75 % box is empty', () => {
  expect(kindOf(UNTICKED_LIST)).toEqual({ kind: undefined, european: false })
})

test('proposes help to persons in need, to confirm, when its box is ticked', () => {
  const ticked = UNTICKED_LIST.replace('[ ] Organisme sans but', '☒ Organisme sans but').replace('[X] Asso', '☐ Asso')
  expect(kindOf(ticked).kind).toEqual({
    kind: 'personsInNeed',
    certain: false,
    clue: '☒ Organisme sans but lucratif fournissant gratuitement une aide alimentaire ou des soins médicaux à des personnes',
  })
})

test('reads ticks drawn in many ways, including the X of a filled PDF form', () => {
  for (const tick of ['[X]', '(x)', '☑', '■', '✓', 'X'])
    expect(kindOf(`${tick} Organisme fournissant gratuitement une aide alimentaire`).kind?.kind).toBe('personsInNeed')
})

test('is sure of help to persons in need when the receipt names its rate or its article', () => {
  for (const text of [
    'Organisme visé au 1 ter de l’article 200 du CGI',
    'Organisme d’aide aux personnes en difficulté (article 200-1 ter du CGI)',
    'Ce don ouvre droit à une réduction de 75 % de son montant',
    'Don ouvrant droit à la réduction « loi Coluche »',
  ])
    expect(kindOf(text).kind).toMatchObject({ kind: 'personsInNeed', certain: true })
})

test('recognizes a party donation from the party or its financial agent named', () => {
  expect(kindOf('Reçu délivré par le mandataire financier du parti').kind).toMatchObject({
    kind: 'politicalParty',
    certain: true,
  })
  expect(kindOf('Dons aux partis politiques, article 200 du CGI').kind?.kind).toBe('politicalParty')
})

test('proposes help to victims of domestic violence, to confirm', () => {
  expect(kindOf('Accompagnement gratuit des victimes de violences conjugales').kind).toMatchObject({
    kind: 'domesticViolence',
    certain: false,
  })
})

test('reads no kind from article 200 alone, which covers several rates', () => {
  expect(kindOf('[X] 200 du CGI  [ ] 978 du CGI').kind).toBeUndefined()
})

test('spots a body based in another European state from its ticked box', () => {
  expect(kindOf('☒ Organisme établi dans un Etat membre de l’Union européenne autre que la France').european).toBe(true)
})
