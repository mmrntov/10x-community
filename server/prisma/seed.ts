// Puts the seed data back in its original state (specs/stage-2.md, "נתוני בסיס").
// Safe to run again: seed rows are upserted by their fixed ids, and rows made in the app are never touched.
import { prisma } from '../src/db.ts'
import { comments, likes, posts, users } from './seedData.ts'

const now = Date.now()
const at = (minutesAgo: number) => new Date(now - minutesAgo * 60_000)

async function main() {
  await prisma.$transaction(async (tx) => {
    for (const { id, ...data } of users) {
      await tx.user.upsert({ where: { id }, create: { id, ...data }, update: data })
    }
    for (const { id, authorId, content, minutesAgo } of posts) {
      const data = { authorId, content, createdAt: at(minutesAgo), updatedAt: at(minutesAgo) }
      await tx.post.upsert({ where: { id }, create: { id, ...data }, update: data })
    }
    for (const { id, postId, authorId, content, minutesAgo } of comments) {
      const data = { postId, authorId, content, createdAt: at(minutesAgo) }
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
  console.log(`Seed done: ${counts[0]} users, ${counts[1]} posts, ${counts[2]} comments, ${counts[3]} likes.`)
}

try {
  await main()
} finally {
  await prisma.$disconnect()
}
