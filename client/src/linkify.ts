// Finds web addresses in user text, so they can be shown as links (specs/extras.md, section 2).
// The result is plain data. The component turns it into React elements, never into HTML.

export type Piece = { text: string } | { text: string; href: string }

// A candidate starts at the beginning, after any whitespace (line breaks too), after "(" or after "-" (as in "ב-https://…"),
// and runs to the next whitespace. The letter case of "http" does not matter.
const CANDIDATE = /(^|[\s(-])(https?:\/\/\S+)/giu
// Punctuation at the end belongs to the sentence, not to the address.
const TRAILING = /[.,!?:;]+$/u

/** Cuts trailing punctuation, and a ")" that closes a "(" from outside the address. */
function trimEnd(candidate: string): string {
  let address = candidate
  for (;;) {
    const before = address
    address = address.replace(TRAILING, '')
    if (address.endsWith(')')) {
      const opened = address.split('(').length - 1
      const closed = address.split(')').length - 1
      if (closed > opened) address = address.slice(0, -1)
    }
    if (address === before) return address
  }
}

/** The checked address, or null when it is not an http(s) address with a host. */
function safeHref(address: string): string | null {
  try {
    const url = new URL(address)
    if ((url.protocol !== 'https:' && url.protocol !== 'http:') || url.hostname === '') return null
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

export const hasLink = (text: string) => linkify(text).some((piece) => 'href' in piece)
