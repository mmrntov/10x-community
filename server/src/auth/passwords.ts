import argon2 from 'argon2'

/** Argon2id; the library makes a new salt for every password. */
export const hashPassword = (password: string) => argon2.hash(password, { type: argon2.argon2id })

// A fixed hash to check against when there is no user or no password,
// so the answer takes the same time and does not tell whether the email is registered.
// Made when the server starts, so even the first check after a start takes the usual time.
const dummyHash = hashPassword('not-a-real-password-just-for-timing')

export async function passwordMatches(hash: string | null | undefined, password: string) {
  try {
    const matches = await argon2.verify(hash ?? (await dummyHash), password)
    return Boolean(hash) && matches
  } catch {
    return false
  }
}
