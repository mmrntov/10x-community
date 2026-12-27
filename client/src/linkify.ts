// Finds web addresses in user text, so they can be shown as links (specs/extras.md, section 2).
// The result is plain data. The component turns it into React elements, never into HTML.

export type Piece = { text: string } | { text: string; href: string }

// A candidate starts at the beginning, after any whitespace (line breaks too), after "(", an opening quote, or "-" (as in "ב-https://…"),
// and runs to the next whitespace. The letter case of "http" does not matter.
const CANDIDATE = /(^|[\s("'״«-])(https?:\/\/\S+)/giu
// Punctuation, quotes and hidden direction marks at the end belong to the sentence, not to the address.
const TRAILING = new Set(['.', ',', '!', '?', ':', ';', '"', "'", '״', '»', '\u200E', '\u200F'])

/** Cuts trailing punctuation, and a ")" that closes a "(" from outside the address. Linear in the length. */
function trimEnd(candidate: string): string {
  let opened = 0
  let closed = 0
  for (const char of candidate) {
    if (char === '(') opened++
    else if (char === ')') closed++
  }
  let end = candidate.length
  for (;;) {
    const last = candidate[end - 1]
    if (TRAILING.has(last)) end--
    else if (last === ')' && closed > opened) {
      end--
      closed--
    } else return candidate.slice(0, end)
  }
}

/** The checked address, or null when it is not an http(s) address with a host. */
function safeHref(address: string): string | null {
  try {
    const url = new URL(address)
    if ((url.protocol !== 'https:' && url.protocol !== 'http:') || url.hostname === '') return null
    // "https://google.com@evil.com" goes to evil.com: a known way to mislead.
    if (url.username !== '' || url.password !== '') return null
    return url.href
  } catch {
    return null
  }
}

export function linkify(text: string): Piece[] {
  const pieces: Piece[] = []
  let plainStart = 0
  for (const match of text.matchAll(CANDIDATE)) {
    const start = match.index + match[1].length
    const address = trimEnd(match[2])
    const href = safeHref(address)
    if (!href) continue
    if (start > plainStart) pieces.push({ text: text.slice(plainStart, start) })
    pieces.push({ text: address, href })
    plainStart = start + address.length
  }
  if (plainStart < text.length) pieces.push({ text: text.slice(plainStart) })
  return pieces
}

export const hasLink = (pieces: Piece[]) => pieces.some((piece) => 'href' in piece)
