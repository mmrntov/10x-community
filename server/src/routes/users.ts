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

/** At most this many members are read (specs/extras.md, section 1). Enough for a course, without pages. */
export const MEMBERS_LIMIT = 500
// Hebrew names before English ones, and capitals and small letters together, whatever the database settings.
const byName = new Intl.Collator(['he', 'en'], { sensitivity: 'base' })

/** Every member, by name, with only public fields: never an email or anything about signing in. */
usersRouter.get('/users', async (request, response) => {
  const me = userIdOf(request)
  const users = await prisma.user.findMany({
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    take: MEMBERS_LIMIT,
    select: { ...userFields, followers: { where: { followerId: me }, select: { followerId: true } } },
  })
  const items = users
    .map(({ followers, ...user }) => ({ ...user, followedByMe: followers.length > 0 }))
    .toSorted((a, b) => byName.compare(a.name, b.name) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
  response.json({ items })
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
