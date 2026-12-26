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
} as const

/** The signed-in user, with private details only they see (specs/stage-3.md). Never the hash itself. */
export async function findMe(id: string) {
  const user = await prisma.user.findUnique({ where: { id }, select: meFields })
  if (!user) throw notFound()
  const { email, googleEmail, passwordHash, ...rest } = user
  return { ...rest, email: email ?? googleEmail, hasPassword: passwordHash !== null }
}
