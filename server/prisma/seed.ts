// Puts the seed data back in its original state (specs/stage-2.md, "נתוני בסיס").
// Safe to run again: seed rows are upserted by their fixed ids, and rows made in the app are never touched.
import { hashPassword } from '../src/auth/passwords.ts'
import { seedPassword } from '../src/config.ts'
import { prisma } from '../src/db.ts'
import { comments, likes, posts, users } from './seedData.ts'

const now = Date.now()
const at = (minutesAgo: number) => new Date(now - minutesAgo * 60_000)

/**
 * Seed users can sign in with SEED_PASSWORD from .env (specs/stage-3.md). Without it they have no password.
 * Every run puts the password back, like the content. Never set it on the real server.
 */
async function seedPasswordHash() {
  const password = seedPassword()
  if (!password) return null
  if (password.length < 8) throw new Error('SEED_PASSWORD must be at least 8 characters.')
  return hashPassword(password)
}

async function main() {
  // Someone may have signed up with a seed address, e.g. dana@example.com: say so instead of crashing.
  const taken = await prisma.user.findMany({
    where: { email: { in: users.map((user) => user.email) }, id: { notIn: users.map((user) => user.id) } },
    select: { email: true },
  })
  if (taken.length) {
    throw new Error(`These seed addresses belong to other users: ${taken.map((user) => user.email).join(', ')}`)
  }
  const passwordHash = await seedPasswordHash()
  await prisma.$transaction(async (tx) => {
    for (const { id, ...data } of users) {
      const user = { ...data, passwordHash, googleSub: null, googleEmail: null }
      // A new password version, so tokens from before the reset stop working.
      await tx.user.upsert({ where: { id }, create: { id, ...user }, update: { ...user, tokenVersion: { increment: 1 } } })
    }
    for (const { id, authorId, content, minutesAgo } of posts) {
      const data = { authorId, content, imageUrl: null, createdAt: at(minutesAgo), updatedAt: at(minutesAgo) }
      await tx.post.upsert({ where: { id }, create: { id, ...data }, update: data })
    }
    for (const { id, postId, authorId, content, minutesAgo } of comments) {
      const data = { postId, authorId, content, createdAt: at(minutesAgo), editedAt: null }
      await tx.comment.upsert({ where: { id }, create: { id, ...data }, update: data })
    }
    await tx.like.createMany({ data: likes, skipDuplicates: true })
    // About 40 queries in a row: the default 5 seconds is too short for a remote database such as Neon.
  }, { timeout: 60_000 })

  const counts = await Promise.all([
    prisma.user.count({ where: { id: { startsWith: 'seed-' } } }),
    prisma.post.count({ where: { id: { startsWith: 'seed-' } } }),
    prisma.comment.count({ where: { id: { startsWith: 'seed-' } } }),
    prisma.like.count({ where: { OR: likes.map(({ postId, userId }) => ({ postId, userId })) } }),
  ])
  console.log(`Seed done: ${counts[0]} users (${passwordHash ? 'with' : 'without'} a password), ${counts[1]} posts, ${counts[2]} comments, ${counts[3]} likes.`)
}

try {
  await main()
} finally {
  await prisma.$disconnect()
}
