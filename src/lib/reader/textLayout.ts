// Puts the pieces of text of a page back into lines, from where they sit on the page. A PDF does not keep its text
// in reading order: a receipt filled by software often draws every label first, then every value, so the order of
// the file would put « Montant » far from « 50,00 € ». Pure: the positions come from pdf.js.

// x, y: top-left corner in page pixels, y going down; height: of the letters, which sets what counts as the same line.
export type PlacedText = { text: string; x: number; y: number; width: number; height: number }

// Two pieces whose vertical middles are closer than this share a line, in letter heights.
const SAME_LINE_RATIO = 0.5
// A gap wider than this, in letter heights, is a separate column: two spaces mark it for the parser.
const COLUMN_GAP_RATIO = 1.5
// A gap narrower than this, in letter heights, is inside a word: no space added.
const WORD_GAP_RATIO = 0.15

const middle = (piece: PlacedText) => piece.y + piece.height / 2

function groupLines(pieces: PlacedText[]): PlacedText[][] {
  const lines: PlacedText[][] = []
  for (const piece of [...pieces].sort((first, second) => middle(first) - middle(second))) {
    const line = lines.at(-1) ?? []
    const last = line.at(-1)
    const sameLine =
      last && Math.abs(middle(last) - middle(piece)) <= Math.min(last.height, piece.height) * SAME_LINE_RATIO
    if (sameLine) line.push(piece)
    else lines.push([piece])
  }
  return lines
}

function separator(previous: PlacedText, next: PlacedText) {
  const gap = next.x - (previous.x + previous.width)
  const height = Math.min(previous.height, next.height)
  if (gap > height * COLUMN_GAP_RATIO) return '  '
  if (gap > height * WORD_GAP_RATIO && !previous.text.endsWith(' ') && !next.text.startsWith(' ')) return ' '
  return ''
}

function joinLine(line: PlacedText[]) {
  const pieces = [...line].sort((first, second) => first.x - second.x)
  return pieces.map((piece, index) => (index ? separator(pieces[index - 1], piece) : '') + piece.text).join('')
}

export const layoutLines = (pieces: PlacedText[]) =>
  groupLines(pieces.filter((piece) => piece.text.trim() && piece.height > 0))
    .map(joinLine)
    .join('\n')
