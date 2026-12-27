import { Router } from 'express'
import { userIdOf } from '../auth/requireUser.ts'
import { prisma } from '../db.ts'
import { authorFields, insertForPost, requirePost } from '../posts.ts'

export const likesRouter = Router()

/** The like state after the change. Sending the same request twice gives the same result. */
async function likeState(postId: string, me: string) {
  const [likeCount, mine] = await Promise.all([
    prisma.like.count({ where: { postId } }),
    prisma.like.count({ where: { postId, userId: me } }),
  ])
  return { likeCount, likedByMe: mine > 0 }
}

likesRouter.put('/posts/:id/like', async (request, response) => {
  const postId = request.params.id
  const me = userIdOf(request)
  await requirePost(postId)
  // skipDuplicates: a second like, even at the same moment, does not create a second row or an error.
  await insertForPost(() =>
    prisma.like.createMany({ data: [{ postId, userId: me }], skipDuplicates: true }),
  )
  response.json(await likeState(postId, me))
})

likesRouter.delete('/posts/:id/like', async (request, response) => {
  const postId = request.params.id
  await requirePost(postId)
  const me = userIdOf(request)
  await prisma.like.deleteMany({ where: { postId, userId: me } })
  response.json(await likeState(postId, me))
})

/** Who liked a post, the latest like first (specs/extras.md, section 4). Only name and picture, never an email. */
export const LIKE_LIST_LIMIT = 200

likesRouter.get('/posts/:id/likes', async (request, response) => {
  const postId = request.params.id
  await requirePost(postId)
  const likes = await prisma.like.findMany({
    where: { postId },
    orderBy: [{ createdAt: 'desc' }, { userId: 'desc' }],
    take: LIKE_LIST_LIMIT,
    select: { user: { select: authorFields } },
  })
  response.json({ items: likes.map((like) => like.user) })
})
