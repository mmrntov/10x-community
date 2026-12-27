import { Router } from 'express'
import { userIdOf } from '../auth/requireUser.ts'
import { prisma } from '../db.ts'
import { notFound } from '../errors.ts'
import { findMe } from '../me.ts'
import { listPosts } from '../posts.ts'

const userFields = { id: true, name: true, avatarUrl: true, bio: true } as const

export const usersRouter = Router()

usersRouter.get('/me', async (request, response) => {
  response.json(await findMe(userIdOf(request)))
})

usersRouter.get('/users/:id', async (request, response) => {
  const me = userIdOf(request)
  const user = await prisma.user.findUnique({
    where: { id: request.params.id },
    select: {
      ...userFields,
      _count: { select: { posts: true, followers: true, following: true } },
      followers: { where: { followerId: me }, select: { followerId: true } },
    },
  })
  if (!user) throw notFound()
  const { _count, followers, ...rest } = user
  response.json({
    ...rest,
    postCount: _count.posts,
    followerCount: _count.followers,
    followingCount: _count.following,
    followedByMe: followers.length > 0,
  })
})

usersRouter.get('/users/:id/posts', async (request, response) => {
  const exists = await prisma.user.findUnique({ where: { id: request.params.id }, select: { id: true } })
  if (!exists) throw notFound()
  response.json(await listPosts(userIdOf(request), request.query.cursor, { authorId: request.params.id }))
})
