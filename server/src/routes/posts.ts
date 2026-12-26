import { Router } from 'express'
import { CURRENT_USER_ID } from '../currentUser.ts'
import { prisma } from '../db.ts'
import { forbidden, notFound } from '../errors.ts'
import { findPost, listPosts, postFields, toPost } from '../posts.ts'
import { contentSchema, parseBody } from '../validation.ts'

export const MAX_POST_LENGTH = 2000
const postBody = contentSchema(MAX_POST_LENGTH)

export const postsRouter = Router()

postsRouter.get('/posts', async (request, response) => {
  response.json(await listPosts(request.query.cursor))
})

postsRouter.get('/posts/:id', async (request, response) => {
  const post = await findPost(request.params.id)
  if (!post) throw notFound()
  response.json(post)
})

postsRouter.post('/posts', async (request, response) => {
  const { content } = parseBody(postBody, request.body)
  const row = await prisma.post.create({ data: { authorId: CURRENT_USER_ID, content }, select: postFields })
  response.status(201).json(toPost(row))
})

/**
 * Only the author may change or delete a post. The change itself checks the author too,
 * so a post deleted in the meantime (another tab, a double click) gives 404 and not 500.
 */
async function explainNoChange(id: string): Promise<never> {
  const post = await prisma.post.findUnique({ where: { id }, select: { authorId: true } })
  throw post ? forbidden() : notFound()
}

postsRouter.patch('/posts/:id', async (request, response) => {
  const { id } = request.params
  const mine = { id, authorId: CURRENT_USER_ID }
  // 404 and 403 come before 400: nobody learns whether their text was valid for a post they may not edit.
  if (!(await prisma.post.count({ where: mine }))) await explainNoChange(id)
  const { content } = parseBody(postBody, request.body)
  const { count } = await prisma.post.updateMany({ where: mine, data: { content } })
  const post = count ? await findPost(id) : null
  if (!post) await explainNoChange(id)
  response.json(post)
})

postsRouter.delete('/posts/:id', async (request, response) => {
  const { id } = request.params
  // Comments and likes go with it (onDelete: Cascade).
  const { count } = await prisma.post.deleteMany({ where: { id, authorId: CURRENT_USER_ID } })
  if (!count) await explainNoChange(id)
  response.status(204).end()
})
