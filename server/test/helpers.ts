import { createApp } from '../src/app.ts'
import { prisma } from '../src/db.ts'
import { apiRouters } from '../src/routes/index.ts'

export const app = createApp(apiRouters)

/** Ids of rows a test file made. Only these are deleted at the end; seed data stays. */
export const created = { posts: new Set<string>(), users: new Set<string>() }

export async function cleanUp() {
  // Comments and likes of these posts go with them (onDelete: Cascade).
  await prisma.post.deleteMany({ where: { id: { in: [...created.posts] } } })
  await prisma.post.deleteMany({ where: { authorId: { in: [...created.users] } } })
  await prisma.user.deleteMany({ where: { id: { in: [...created.users] } } })
  created.posts.clear()
  created.users.clear()
  await prisma.$disconnect()
}

/** A user who is not the current user, for 403 checks. */
export async function otherUser() {
  const user = await prisma.user.create({ data: { id: `test-${crypto.randomUUID()}`, name: 'משתמש בדיקה' } })
  created.users.add(user.id)
  return user
}
