// Editing my own profile and password (specs/stage-3.md). There is no id in these requests: always the token's user.
import { Router } from 'express'
import { z } from 'zod'
import type { Limits } from '../auth/limiter.ts'
import { hashPassword, passwordMatches } from '../auth/passwords.ts'
import { userIdOf } from '../auth/requireUser.ts'
import { issueToken } from '../auth/tokens.ts'
import { prisma } from '../db.ts'
import { HttpError, notFound } from '../errors.ts'
import { findMe } from '../me.ts'
import { parseBody, storable } from '../validation.ts'
import { nameSchema, passwordSchema } from './auth.ts'

const AVATAR_MESSAGE = 'קישור התמונה צריך להתחיל ב-https://.'

const profileBody = z.object({
  name: nameSchema.optional(),
  bio: z
    .string({ error: 'הבקשה לא תקינה.' })
    .trim()
    .max(300, 'התיאור יכול להיות עד 300 תווים.')
    .refine(storable, 'הבקשה לא תקינה.')
    .nullable()
    .optional(),
  avatarUrl: z.string({ error: AVATAR_MESSAGE }).trim().refine(storable, 'הבקשה לא תקינה.').nullable().optional(),
})

const passwordBody = z.object({
  currentPassword: z.string({ error: 'הסיסמה הנוכחית שגויה.' }).min(1, 'הסיסמה הנוכחית שגויה.').max(128, 'הסיסמה הנוכחית שגויה.'),
  newPassword: passwordSchema,
})

export const meRouter = Router()

meRouter.patch('/me', async (request, response) => {
  const id = userIdOf(request)
  const { name, bio, avatarUrl } = parseBody(profileBody, request.body)
  const current = await prisma.user.findUnique({ where: { id }, select: { avatarUrl: true } })
  if (!current) throw notFound()
  let avatar: string | null | undefined = avatarUrl
  if (avatarUrl === '') avatar = null
  // Only https:// addresses, so a link can never run code (javascript:, data:). The seed's /avatars/… may stay as it is.
  else if (avatarUrl && avatarUrl !== current.avatarUrl && (!avatarUrl.startsWith('https://') || avatarUrl.length > 500)) {
    throw new HttpError('validation', AVATAR_MESSAGE)
  }
  await prisma.user.update({
    where: { id },
    data: { name, bio: bio === '' ? null : bio, avatarUrl: avatar },
  })
  response.json(await findMe(id))
})

meRouter.put('/me/password', async (request, response) => {
  const id = userIdOf(request)
  const limiter = (request.app.locals.limits as Limits).passwordChange
  const { currentPassword, newPassword } = parseBody(passwordBody, request.body)
  const user = await prisma.user.findUnique({ where: { id }, select: { passwordHash: true } })
  if (!user) throw notFound()
  if (!user.passwordHash) throw new HttpError('validation', 'לחשבון הזה אין סיסמה.')
  // Counted before the check, so parallel requests cannot all try a guess.
  if (!limiter.tryAttempt(id)) throw new HttpError('rate_limited')
  if (!(await passwordMatches(user.passwordHash, currentPassword))) throw new HttpError('forbidden', 'הסיסמה הנוכחית שגויה.')
  limiter.reset(id)
  // A new token version: every token from before the change stops working, and this answer gives a new one.
  const updated = await prisma.user.update({
    where: { id },
    data: { passwordHash: await hashPassword(newPassword), tokenVersion: { increment: 1 } },
    select: { id: true, tokenVersion: true },
  })
  response.json({ token: await issueToken(updated) })
})
