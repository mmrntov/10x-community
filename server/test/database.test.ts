// Needs a database that `npm run db:seed` already ran on (specs/stage-2.md).
import { afterAll, describe, expect, it } from 'vitest'
import { prisma } from '../src/db.ts'
import { DANA } from './helpers.ts'

afterAll(() => prisma.$disconnect())

describe('database', () => {
  it('has the seed data', async () => {
    const seed = { id: { startsWith: 'seed-' } }
    expect(await prisma.user.count({ where: seed })).toBe(5)
    expect(await prisma.post.count({ where: seed })).toBe(25)
    expect(await prisma.comment.count({ where: seed })).toBe(10)
    const seedLikes = { postId: { startsWith: 'seed-' }, userId: { startsWith: 'seed-' } }
    expect(await prisma.like.count({ where: seedLikes })).toBeGreaterThanOrEqual(15)
  })

  it('has דנה לוי, the user most tests act as', async () => {
    const user = await prisma.user.findUnique({ where: { id: DANA } })
    expect(user?.name).toBe('דנה לוי')
  })

  it('deletes the comments and likes of a deleted post, and counts a like once', async () => {
    const post = await prisma.post.create({ data: { authorId: DANA, content: 'test: cascade' } })
    try {
      await prisma.comment.create({ data: { postId: post.id, authorId: DANA, content: 'test' } })
      await prisma.like.create({ data: { postId: post.id, userId: DANA } })
      await expect(prisma.like.create({ data: { postId: post.id, userId: DANA } })).rejects.toThrow()
    } finally {
      await prisma.post.delete({ where: { id: post.id } })
    }
    expect(await prisma.comment.count({ where: { postId: post.id } })).toBe(0)
    expect(await prisma.like.count({ where: { postId: post.id } })).toBe(0)
  })
})
