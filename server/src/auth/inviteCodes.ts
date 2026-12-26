import { randomInt } from 'node:crypto'
import type { Prisma } from '../generated/prisma/client.ts'
import { HttpError } from '../errors.ts'

// No 0/O or 1/I, which are easy to mix up.
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
export const INVALID_INVITE = 'קוד ההזמנה לא תקין, או שפג תוקפו.'

/** 12 random characters, from a secure random source. */
export const newInviteCode = () => Array.from({ length: 12 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('')

/** "zj4v 8bhb-gxdd" → "ZJ4V8BHBGXDD": spaces and dashes go, letters become capitals. */
export const normalizeInviteCode = (code: string) => code.replace(/[\s-]/g, '').toUpperCase()

/** "ZJ4V8BHBGXDD" → "ZJ4V-8BHB-GXDD", for people to read. */
export const formatInviteCode = (code: string) => code.match(/.{1,4}/g)?.join('-') ?? code

/**
 * Inside a transaction: locks the code's row, so two sign-ups at the same moment cannot both take the last use.
 * Returns the code's id, or throws 400 when it is missing, expired or used up.
 */
export async function claimInviteCode(tx: Prisma.TransactionClient, code: string): Promise<string> {
  const normalized = normalizeInviteCode(code)
  const rows = await tx.$queryRaw<{ id: string; maxUses: number; expiresAt: Date }[]>`
    SELECT "id", "maxUses", "expiresAt" FROM "InviteCode" WHERE "code" = ${normalized} FOR UPDATE`
  const invite = rows[0]
  if (!invite || invite.expiresAt.getTime() <= Date.now()) throw new HttpError('validation', INVALID_INVITE)
  const used = await tx.user.count({ where: { inviteCodeId: invite.id } })
  if (used >= invite.maxUses) throw new HttpError('validation', INVALID_INVITE)
  return invite.id
}
