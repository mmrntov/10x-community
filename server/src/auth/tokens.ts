// The server's own JWT (specs/stage-3.md, "JWT"): HS256 only, one hour, sent in the Authorization header only.
import { randomUUID } from 'node:crypto'
import { jwtVerify, SignJWT } from 'jose'
import { jwtSecret } from '../config.ts'

const ISSUER = 'rshet-10x'
const AUDIENCE = 'rshet-10x'
export const TOKEN_LIFETIME_SECONDS = 60 * 60

export type TokenClaims = { userId: string; version: number; jti: string; expiresAt: Date }

/** A new token for a user. It holds only ids and times: its content is encoded, not encrypted. */
export function issueToken(user: { id: string; tokenVersion: number }) {
  return new SignJWT({ ver: user.tokenVersion })
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setSubject(user.id)
    .setJti(randomUUID())
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(`${TOKEN_LIFETIME_SECONDS}s`)
    .sign(jwtSecret())
}

/** Checks the signature (HS256 only), expiry, issuer and audience. Throws on any problem. */
export async function readToken(token: string): Promise<TokenClaims> {
  const { payload } = await jwtVerify(token, jwtSecret(), {
    algorithms: ['HS256'],
    issuer: ISSUER,
    audience: AUDIENCE,
    requiredClaims: ['sub', 'jti', 'exp', 'iat'],
    // Not older than an hour, whatever `exp` says, and not issued in the future.
    maxTokenAge: `${TOKEN_LIFETIME_SECONDS}s`,
  })
  if (typeof payload.ver !== 'number' || !payload.sub || !payload.jti || !payload.exp) throw new Error('bad claims')
  return { userId: payload.sub, version: payload.ver, jti: payload.jti, expiresAt: new Date(payload.exp * 1000) }
}
