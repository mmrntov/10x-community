import { prisma } from './db.ts'
import { notFound } from './errors.ts'

const meFields = {
  id: true,
  name: true,
  avatarUrl: true,
  bio: true,
  email: true,
  googleEmail: true,
  passwordHash: true,
  _count: { select: { following: true } },
} as const

/** The signed-in user, with private details only they see (specs/stage-3.md). Never the hash itself. */
export async function findMe(id: string) {
  const user = await prisma.user.findUnique({ where: { id }, select: meFields })
  if (!user) throw notFound()
  const { email, googleEmail, passwordHash, _count, ...rest } = user
  // followingCount tells the screen which empty personal Feed message to show.
  return { ...rest, email: email ?? googleEmail, hasPassword: passwordHash !== null, followingCount: _count.following }
}
