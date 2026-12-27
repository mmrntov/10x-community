// Follow, Unfollow and the personal Feed (specs/stage-3.md). Always the token's user's own follows.
import { Router } from 'express'
import { userIdOf } from '../auth/requireUser.ts'
import { prisma } from '../db.ts'
import { HttpError, notFound } from '../errors.ts'
import { listPosts } from '../posts.ts'

export const followRouter = Router()

async function followState(userId: string, me: string) {
  const [followerCount, mine] = await Promise.all([
    prisma.follow.count({ where: { followingId: userId } }),
    prisma.follow.count({ where: { followingId: userId, followerId: me } }),
  ])
  return { followerCount, followedByMe: mine > 0 }
}

async function requireUser(id: string) {
  if (!(await prisma.user.count({ where: { id } }))) throw notFound()
}

followRouter.put('/users/:id/follow', async (request, response) => {
  const me = userIdOf(request)
  const target = request.params.id
  await requireUser(target)
  if (target === me) throw new HttpError('validation', 'אי אפשר לעקוב אחרי עצמך.')
  try {
    // skipDuplicates: following twice, even at the same moment, is one follow.
    await prisma.follow.createMany({ data: [{ followerId: me, followingId: target }], skipDuplicates: true })
  } catch (error) {
    // The user was deleted between the check and the insert (foreign key).
    if ((error as { code?: string }).code === 'P2003') throw notFound()
    throw error
  }
  response.json(await followState(target, me))
})

followRouter.delete('/users/:id/follow', async (request, response) => {
  const me = userIdOf(request)
  const target = request.params.id
  await requireUser(target)
  await prisma.follow.deleteMany({ where: { followerId: me, followingId: target } })
  response.json(await followState(target, me))
})

/** Posts by the people I follow, without mine: 20 a page, newest first, the same cursor as the Feed. */
followRouter.get('/feed/following', async (request, response) => {
  const me = userIdOf(request)
  response.json(await listPosts(me, request.query.cursor, { author: { followers: { some: { followerId: me } } } }))
})
