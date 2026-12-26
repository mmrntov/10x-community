import type { Request, RequestHandler } from 'express'
import { prisma } from '../db.ts'
import { HttpError, unauthorized } from '../errors.ts'
import { readToken, type TokenClaims } from './tokens.ts'

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      /** Set by requireUser: who sent the request, from the token only. */
      auth?: TokenClaims
    }
  }
}

/**
 * Every API request after this point needs `Authorization: Bearer <token>` (specs/stage-3.md).
 * No cookie, no address parameter. Any problem is the same 401, with no detail about which check failed.
 */
export const requireUser: RequestHandler = async (request, _response, next) => {
  const match = /^Bearer ([A-Za-z0-9._-]+)$/.exec(request.headers.authorization ?? '')
  if (!match) throw unauthorized()
  let claims: TokenClaims
  try {
    claims = await readToken(match[1])
  } catch {
    throw unauthorized()
  }
  const [user, revoked] = await Promise.all([
    prisma.user.findUnique({ where: { id: claims.userId }, select: { tokenVersion: true } }),
    prisma.revokedToken.count({ where: { jti: claims.jti } }),
  ])
  if (!user || revoked || user.tokenVersion !== claims.version) throw unauthorized()
  request.auth = claims
  next()
}

/** The signed-in user's id. Only for routes behind requireUser. */
export function userIdOf(request: Request): string {
  if (!request.auth) throw new HttpError('unauthorized')
  return request.auth.userId
}
