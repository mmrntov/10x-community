// Sign-up, sign-in and sign-out (specs/stage-3.md, "הרשמה והתחברות").
import { Router } from 'express'
import { z } from 'zod'
import { google, nameFromGoogle, pictureFromGoogle } from '../auth/google.ts'
import { claimInviteCode, INVALID_INVITE } from '../auth/inviteCodes.ts'
import type { Limits } from '../auth/limiter.ts'
import { hashPassword, passwordMatches } from '../auth/passwords.ts'
import { requireUser } from '../auth/requireUser.ts'
import { issueToken } from '../auth/tokens.ts'
import { googleClientId } from '../config.ts'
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

const googleBody = z.object({
  credential: z.string({ error: 'הבקשה לא תקינה.' }).min(1, 'הבקשה לא תקינה.').max(4096, 'הבקשה לא תקינה.'),
  inviteCode: z.string().trim().max(64, INVALID_INVITE).refine(storable, 'הבקשה לא תקינה.').optional(),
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
  // Bonus (specs/stage-3.md): each attempt is counted before the password check, so parallel guesses cannot slip by.
  const limits = request.app.locals.limits as Limits
  const ip = request.ip ?? 'unknown'
  // The IP first: a blocked IP then never adds email entries, so one IP cannot fill the table and block everyone.
  if (!limits.loginIp.tryAttempt(ip)) throw new HttpError('rate_limited')
  if (!limits.loginEmail.tryAttempt(email)) {
    limits.loginIp.undo(ip)
    throw new HttpError('rate_limited')
  }
  let user
  try {
    user = await prisma.user.findUnique({ where: { email }, select: { id: true, tokenVersion: true, passwordHash: true } })
  } catch (error) {
    // A database error is not a wrong password: take the attempt back.
    limits.loginIp.undo(ip)
    limits.loginEmail.undo(email)
    throw error
  }
  // The same check and the same message whether the address or the password is wrong.
  if (!(await passwordMatches(user?.passwordHash, password)) || !user) throw new HttpError('invalid_credentials')
  // A right password: this attempt was not a failure.
  limits.loginEmail.reset(email)
  limits.loginIp.undo(ip)
  response.json(await signedIn(user))
})

authRouter.post('/auth/google', async (request, response) => {
  // Without a Client ID the library would not check whom the ID token was made for: no Google sign-in at all.
  const clientId = googleClientId()
  if (!clientId) throw new HttpError('not_found')
  const { credential, inviteCode } = parseBody(googleBody, request.body)
  let profile
  try {
    profile = await google.verify(credential, clientId)
  } catch {
    throw new HttpError('invalid_credentials', 'ההתחברות עם Google נכשלה. נסו שוב.')
  }
  const select = { id: true, tokenVersion: true } as const
  // By `sub`, Google's fixed id for the account, never by email. The invite code matters only for a new user.
  const existing = await prisma.user.findUnique({ where: { googleSub: profile.sub }, select })
  if (existing) return void response.json(await signedIn(existing))
  if (!inviteCode) throw new HttpError('invite_required')
  try {
    const { user, isNew } = await prisma.$transaction(async (tx) => {
      let inviteCodeId: string
      try {
        inviteCodeId = await claimInviteCode(tx, inviteCode)
      } catch (error) {
        // Another first sign-in with this account may have waited for the same lock, made the user,
        // and taken the code's last use. Then this one simply signs in.
        const madeMeanwhile = await tx.user.findUnique({ where: { googleSub: profile.sub }, select })
        if (madeMeanwhile) return { user: madeMeanwhile, isNew: false }
        throw error
      }
      const madeMeanwhile = await tx.user.findUnique({ where: { googleSub: profile.sub }, select })
      if (madeMeanwhile) return { user: madeMeanwhile, isNew: false }
      const made = await tx.user.create({
        data: {
          name: nameFromGoogle(profile),
          avatarUrl: pictureFromGoogle(profile),
          googleSub: profile.sub,
          googleEmail: profile.email ?? null,
          inviteCodeId,
        },
        select,
      })
      return { user: made, isNew: true }
    })
    response.status(isNew ? 201 : 200).json(await signedIn(user))
  } catch (error) {
    // Two first sign-ins with the same account at the same moment: the other one made the user.
    if (!isUniqueViolation(error)) throw error
    const user = await prisma.user.findUnique({ where: { googleSub: profile.sub }, select })
    if (!user) throw error
    response.json(await signedIn(user))
  }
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
