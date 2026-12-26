import { randomUUID } from 'node:crypto'
import request from 'supertest'
import { createApp } from '../src/app.ts'
import { newInviteCode } from '../src/auth/inviteCodes.ts'
import { issueToken } from '../src/auth/tokens.ts'
import { prisma } from '../src/db.ts'
import { apiRouters, publicRouters } from '../src/routes/index.ts'

export const app = createApp({ publicRouters, routers: apiRouters })

/** The seed user דנה לוי. Tests act as her unless they say otherwise. */
export const DANA = 'seed-u1'

/** Ids of rows a test file made. Only these are deleted at the end; seed data stays. */
export const created = {
  posts: new Set<string>(),
  users: new Set<string>(),
  invites: new Set<string>(),
  revoked: new Set<string>(),
}

export async function cleanUp() {
  // Comments and likes of these posts go with them (onDelete: Cascade).
  await prisma.post.deleteMany({ where: { id: { in: [...created.posts] } } })
  await prisma.post.deleteMany({ where: { authorId: { in: [...created.users] } } })
  await prisma.comment.deleteMany({ where: { authorId: { in: [...created.users] } } })
  await prisma.like.deleteMany({ where: { userId: { in: [...created.users] } } })
  await prisma.user.deleteMany({ where: { id: { in: [...created.users] } } })
  // Invite codes after the users who joined with them.
  await prisma.inviteCode.deleteMany({ where: { id: { in: [...created.invites] } } })
  await prisma.revokedToken.deleteMany({ where: { jti: { in: [...created.revoked] } } })
  for (const set of Object.values(created)) set.clear()
  await prisma.$disconnect()
}

/** A valid token for a user, as if they had signed in. */
export async function tokenFor(userId: string) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { id: true, tokenVersion: true } })
  return issueToken(user)
}

/** A supertest agent that sends the user's token with every request. */
export async function as(userId: string) {
  return request.agent(app).set('authorization', `Bearer ${await tokenFor(userId)}`)
}

/** A member who is not דנה, for 403 checks. */
export async function otherUser() {
  const user = await prisma.user.create({ data: { id: `test-${randomUUID()}`, name: 'משתמש בדיקה' } })
  created.users.add(user.id)
  return user
}

/** A fresh invite code, deleted at the end. */
export async function newInvite(options: { maxUses?: number; expiresAt?: Date } = {}) {
  const invite = await prisma.inviteCode.create({
    data: {
      code: newInviteCode(),
      maxUses: options.maxUses ?? 10,
      expiresAt: options.expiresAt ?? new Date(Date.now() + 24 * 60 * 60 * 1000),
    },
  })
  created.invites.add(invite.id)
  return invite
}

/** A made-up address that no real person has. */
export const fakeEmail = () => `test-${randomUUID()}@example.com`
