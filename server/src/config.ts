// Settings from the environment (server/.env). An empty value, or one with only spaces, counts as not set.
const read = (name: string) => process.env[name]?.trim() || undefined

/** The key that signs tokens. Required, at least 32 characters (specs/stage-3.md, "JWT"). */
export function jwtSecret(): Uint8Array {
  const value = read('JWT_SECRET')
  if (!value || value.length < 32) {
    // Only the name is printed, never the value.
    throw new Error('JWT_SECRET is missing or shorter than 32 characters. See .env.example.')
  }
  return new TextEncoder().encode(value)
}

export const googleClientId = () => read('GOOGLE_CLIENT_ID')
export const seedPassword = () => read('SEED_PASSWORD')
