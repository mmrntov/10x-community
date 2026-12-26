import { CURRENT_USER_ID } from './currentUser.ts'
import { prisma } from './db.ts'
import type { Prisma } from './generated/prisma/client.ts'
import { notFound } from './errors.ts'
import { after, decodeCursor, PAGE_SIZE, toPage } from './pagination.ts'

export const authorFields = { id: true, name: true, avatarUrl: true } as const

/** Everything needed to build a post in the shape of the API contract. */
export const postFields = {
  id: true,
  content: true,
  createdAt: true,
  updatedAt: true,
  author: { select: authorFields },
  _count: { select: { likes: true, comments: true } },
  likes: { where: { userId: CURRENT_USER_ID }, select: { userId: true } },
} satisfies Prisma.PostSelect

type PostRow = Prisma.PostGetPayload<{ select: typeof postFields }>

export function toPost({ _count, likes, ...post }: PostRow) {
  return { ...post, likeCount: _count.likes, commentCount: _count.comments, likedByMe: likes.length > 0 }
}

export async function findPost(id: string) {
  const row = await prisma.post.findUnique({ where: { id }, select: postFields })
  return row && toPost(row)
}

/** One page of posts, newest first. `where` narrows it, e.g. to one author. */
export async function listPosts(cursorParam: unknown, where: Prisma.PostWhereInput = {}) {
  const cursor = decodeCursor(cursorParam)
  const rows = await prisma.post.findMany({
    where: { AND: [where, after(cursor)] },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: PAGE_SIZE + 1,
    select: postFields,
  })
  return toPage(rows, toPost)
}

/** Throws 404 when the post does not exist. */
export async function requirePost(id: string) {
  if (!(await prisma.post.count({ where: { id } }))) throw notFound()
}

/**
 * Runs an insert that points at a post. If the post was deleted after requirePost
 * (the foreign key fails, Prisma code P2003), the answer is 404 and not 500.
 */
export async function insertForPost<T>(insert: () => Promise<T>): Promise<T> {
  try {
    return await insert()
  } catch (error) {
    if ((error as { code?: string }).code === 'P2003') throw notFound()
    throw error
  }
}
