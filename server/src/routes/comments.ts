import { Router } from 'express'
import { userIdOf } from '../auth/requireUser.ts'
import { prisma } from '../db.ts'
import { forbidden, notFound } from '../errors.ts'
import { authorFields, insertForPost, requirePost } from '../posts.ts'
import { contentSchema, parseBody } from '../validation.ts'

const MAX_COMMENT_LENGTH = 1000
const commentBody = contentSchema(MAX_COMMENT_LENGTH)
const commentFields = { id: true, postId: true, author: { select: authorFields }, content: true, createdAt: true } as const

export const commentsRouter = Router()

commentsRouter.get('/posts/:id/comments', async (request, response) => {
  await requirePost(request.params.id)
  const comments = await prisma.comment.findMany({
    where: { postId: request.params.id },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    select: commentFields,
  })
  response.json(comments)
})

commentsRouter.post('/posts/:id/comments', async (request, response) => {
  await requirePost(request.params.id)
  const { content } = parseBody(commentBody, request.body)
  const comment = await insertForPost(() =>
    prisma.comment.create({
      data: { postId: request.params.id, authorId: userIdOf(request), content },
      select: commentFields,
    }),
  )
  response.status(201).json(comment)
})

/** The comment's author or the post's author may delete a comment. */
commentsRouter.delete('/comments/:id', async (request, response) => {
  const { id } = request.params
  const me = userIdOf(request)
  const allowed = { id, OR: [{ authorId: me }, { post: { authorId: me } }] }
  const { count } = await prisma.comment.deleteMany({ where: allowed })
  if (!count) throw (await prisma.comment.count({ where: { id } })) ? forbidden() : notFound()
  response.status(204).end()
})
