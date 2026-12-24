// The kind of donation a receipt points to. The official model (2041-RD, Cerfa 11580*05) prints every category of
// charity with a box in front: the text of a category says nothing until its box is ticked. The model does not write
// the rate either. So, as the official guidance allows:
// 1. the receipt says « 75 % » or cites article 200, 1 ter: help to persons in need, for sure;
// 2. the box of the help to persons in need is ticked: proposed, to be confirmed by the person;
// 3. otherwise, nothing: the app asks one question (« Que fait surtout cette association ? »).
// A party receipt is told apart by the party or its financial agent, which no charity receipt names.
// https://www.impots.gouv.fr/sites/default/files/formulaires/2041-rd/2023/2041-rd_4298.pdf
import type { DonationKind } from '../tax/kinds.ts'

export type KindGuess = {
  kind: DonationKind
  certain: boolean // false: the person confirms it before it counts
  clue: string // the line of the receipt that led to it, shown to the person
}

export type KindFindings = { kind?: KindGuess; european: boolean }

// Text without accents and with plain quotes, so that OCR and odd encodings match.
const fold = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').replace(/[’‘]/gu, "'")

// A ticked box at the start of a line: « [X] », « (x) », « ☒ », « ■ », « ✓ », or the « X » of a filled PDF form.
const TICKED = /^\s*(?:[[(]\s*[xX✓✔✗✘]\s*[\])]|[☒☑✓✔✗✘■▪●]|[xX](?=\s))\s*/u

const CERTAIN_PERSONS_IN_NEED = /\b75\s?%|200[\s,-]*1\s*ter|1\s*ter de l'article 200|loi coluche/iu
const PERSONS_IN_NEED_BOX = /aide alimentaire|soins medicaux|personnes en difficultes?|favorisant leur logement/iu
const DOMESTIC_VIOLENCE = /victimes? de violences? (?:domestiques?|conjugales?|intrafamiliales?)/iu
const PARTY =
  /partis? politiques?|groupement politique|mandataire financier|association de financement (?:du|d'un) parti/iu
const EUROPEAN_BOX = /etabli dans un etat membre de l'union europeenne|autre que la france/iu

const tickedLines = (lines: string[]) => lines.filter((line) => TICKED.test(line))

function guessFrom(lines: string[]): KindGuess | undefined {
  const folded = lines.map(fold)
  const at = (index: number) => lines[index].trim()
  // Victims of domestic violence share the 75 % article with persons in need, but not in every year: asked apart.
  const violence = folded.findIndex((line) => DOMESTIC_VIOLENCE.test(line))
  if (violence >= 0) return { kind: 'domesticViolence', certain: false, clue: at(violence) }
  const certain = folded.findIndex((line) => CERTAIN_PERSONS_IN_NEED.test(line))
  if (certain >= 0) return { kind: 'personsInNeed', certain: true, clue: at(certain) }
  const party = folded.findIndex((line) => PARTY.test(line))
  if (party >= 0) return { kind: 'politicalParty', certain: true, clue: at(party) }
  const ticked = tickedLines(folded)
  const box = ticked.find((line) => PERSONS_IN_NEED_BOX.test(line))
  return box === undefined ? undefined : { kind: 'personsInNeed', certain: false, clue: at(folded.indexOf(box)) }
}

export function findKind(lines: string[]): KindFindings {
  const european = tickedLines(lines.map(fold)).some((line) => EUROPEAN_BOX.test(line))
  return { kind: guessFrom(lines), european }
}
