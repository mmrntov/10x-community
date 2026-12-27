// The line under each name on the members page (specs/extras.md, section 1).
const BIO_LENGTH = 80

/** The first line of the description, at most 80 characters, never cutting an emoji in half. */
export function shortBio(bio: string): string {
  const line = bio.split('\n')[0].trim()
  const characters = Array.from(line)
  return characters.length > BIO_LENGTH ? `${characters.slice(0, BIO_LENGTH).join('')}…` : line
}
