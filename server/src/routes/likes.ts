import { Router } from 'express'
import { CURRENT_USER_ID } from '../currentUser.ts'
import { prisma } from '../db.ts'
import { insertForPost, requirePost } from '../posts.ts'

export const likesRouter = Router()

/** The like state after the change. Sending the same request twice gives the same result. */
async function likeState(postId: string) {
  const [likeCount, mine] = await Promise.all([
    prisma.like.count({ where: { postId } }),
    prisma.like.count({ where: { postId, userId: CURRENT_USER_ID } }),
  ])
  return { likeCount, likedByMe: mine > 0 }
}

likesRouter.put('/posts/:id/like', async (request, response) => {
  const postId = request.params.id
  await requirePost(postId)
  // skipDuplicates: a second like, even at the same moment, does not create a second row or an error.
  await insertForPost(() =>
    prisma.like.createMany({ data: [{ postId, userId: CURRENT_USER_ID }], skipDuplicates: true }),
  )
  response.json(await likeState(postId))
})

likesRouter.delete('/posts/:id/like', async (request, response) => {
  const postId = request.params.id
  await requirePost(postId)
  await prisma.like.deleteMany({ where: { postId, userId: CURRENT_USER_ID } })
  response.json(await likeState(postId))
})
