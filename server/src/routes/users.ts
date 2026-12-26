import { Router } from 'express'
import { CURRENT_USER_ID } from '../currentUser.ts'
import { prisma } from '../db.ts'
import { notFound } from '../errors.ts'
import { listPosts } from '../posts.ts'

const userFields = { id: true, name: true, avatarUrl: true, bio: true } as const

export const usersRouter = Router()

usersRouter.get('/me', async (_request, response) => {
  const me = await prisma.user.findUnique({ where: { id: CURRENT_USER_ID }, select: userFields })
  if (!me) throw notFound()
  response.json(me)
})

usersRouter.get('/users/:id', async (request, response) => {
  const user = await prisma.user.findUnique({
    where: { id: request.params.id },
    select: { ...userFields, _count: { select: { posts: true } } },
  })
  if (!user) throw notFound()
  const { _count, ...rest } = user
  response.json({ ...rest, postCount: _count.posts })
})

usersRouter.get('/users/:id/posts', async (request, response) => {
  const exists = await prisma.user.findUnique({ where: { id: request.params.id }, select: { id: true } })
  if (!exists) throw notFound()
  response.json(await listPosts(request.query.cursor, { authorId: request.params.id }))
})
