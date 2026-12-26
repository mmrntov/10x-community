// Sign-up, sign-in and sign-out (specs/stage-3.md, "הרשמה והתחברות").
import { Router } from 'express'
import { z } from 'zod'
import { claimInviteCode, INVALID_INVITE } from '../auth/inviteCodes.ts'
import { hashPassword, passwordMatches } from '../auth/passwords.ts'
import { requireUser } from '../auth/requireUser.ts'
import { issueToken } from '../auth/tokens.ts'
import { prisma } from '../db.ts'
import { HttpError } from '../errors.ts'
import { findMe } from '../me.ts'
import { parseBody, storable } from '../validation.ts'

export const nameSchema = z
  .string({ error: 'צריך לכתוב שם.' })
  .trim()
  .min(1, 'צריך לכתוב שם.')
  .max(60, 'השם יכול להיות עד 60 תווים.')
  // A NUL or half an emoji is a bad request (400), not a database error (500).
  .refine(storable, 'הבקשה לא תקינה.')
export const passwordSchema = z
  .string({ error: 'הסיסמה צריכה להיות באורך 8 תווים לפחות.' })
  .min(8, 'הסיסמה צריכה להיות באורך 8 תווים לפחות.')
  .max(128, 'הסיסמה יכולה להיות עד 128 תווים.')
// Lower case, no spaces at the ends: the same address however it was typed.
const emailSchema = z
  .string({ error: 'כתובת הדואר לא תקינה.' })
  .trim()
  .toLowerCase()
  .max(254, 'כתובת הדואר לא תקינה.')
  .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'כתובת הדואר לא תקינה.')
  .refine(storable, 'הבקשה לא תקינה.')

const registerBody = z.object({
  name: nameSchema,
  email: emailSchema,
  password: passwordSchema,
  inviteCode: z.string({ error: INVALID_INVITE }).trim().min(1, INVALID_INVITE).max(64, INVALID_INVITE).refine(storable, 'הבקשה לא תקינה.'),
})
const loginBody = z.object({
  email: z
    .string({ error: 'כתובת הדואר לא תקינה.' })
    .trim()
    .toLowerCase()
    .min(1, 'כתובת הדואר לא תקינה.')
    .max(254, 'כתובת הדואר לא תקינה.')
    .refine(storable, 'הבקשה לא תקינה.'),
  // The same limit as sign-up, so a huge body never reaches Argon2.
  password: z.string({ error: 'צריך לכתוב סיסמה.' }).min(1, 'צריך לכתוב סיסמה.').max(128, 'הדואר או הסיסמה שגויים.'),
})

const isUniqueViolation = (error: unknown) => (error as { code?: string }).code === 'P2002'

async function signedIn(user: { id: string; tokenVersion: number }) {
  return { token: await issueToken(user), user: await findMe(user.id) }
}

export const authRouter = Router()

authRouter.post('/auth/register', async (request, response) => {
  const { name, email, password, inviteCode } = parseBody(registerBody, request.body)
  const passwordHash = await hashPassword(password)
  let user: { id: string; tokenVersion: number }
  try {
    user = await prisma.$transaction(async (tx) => {
      // The invite code is checked before the email, so only people with a code learn which addresses exist.
      const inviteCodeId = await claimInviteCode(tx, inviteCode)
      if (await tx.user.count({ where: { email } })) throw new HttpError('conflict')
      return tx.user.create({ data: { name, email, passwordHash, inviteCodeId }, select: { id: true, tokenVersion: true } })
    })
  } catch (error) {
    // Two sign-ups with the same address at the same moment: the database's unique rule decides.
    if (isUniqueViolation(error)) throw new HttpError('conflict')
    throw error
  }
  response.status(201).json(await signedIn(user))
})

authRouter.post('/auth/login', async (request, response) => {
  const { email, password } = parseBody(loginBody, request.body)
  const user = await prisma.user.findUnique({ where: { email }, select: { id: true, tokenVersion: true, passwordHash: true } })
  // The same check and the same message whether the address or the password is wrong.
  if (!(await passwordMatches(user?.passwordHash, password)) || !user) throw new HttpError('invalid_credentials')
  response.json(await signedIn(user))
})

authRouter.post('/auth/logout', requireUser, async (request, response) => {
  const { jti, expiresAt } = request.auth!
  // The token stops working now; rows past their expiry are no longer needed.
  await prisma.$transaction([
    prisma.revokedToken.deleteMany({ where: { expiresAt: { lt: new Date() } } }),
    prisma.revokedToken.upsert({ where: { jti }, create: { jti, expiresAt }, update: {} }),
  ])
  response.status(204).end()
})
