// Who liked a post (specs/extras.md, section 4). Needs a seeded database.
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { prisma } from '../src/db.ts'
import { as, cleanUp, created, DANA, otherUser } from './helpers.ts'

afterAll(cleanUp)

let api: Awaited<ReturnType<typeof as>>
beforeAll(async () => {
  api = await as(DANA)
})

describe('GET /api/posts/:id/likes', () => {
  test('the latest like first, with only id, name and picture', async () => {
    const [first, second] = [await otherUser(), await otherUser()]
    const post = await prisma.post.create({ data: { authorId: DANA, content: 'פוסט לבדיקת רשימת לייקים' } })
    created.posts.add(post.id)
    await prisma.like.create({ data: { postId: post.id, userId: first.id, createdAt: new Date(Date.now() - 60_000) } })
    await prisma.like.create({ data: { postId: post.id, userId: second.id } })
    const response = await api.get(`/api/posts/${post.id}/likes`)
    expect(response.status).toBe(200)
    expect(response.body.items.map((user: { id: string }) => user.id)).toEqual([second.id, first.id])
    for (const user of response.body.items) expect(Object.keys(user).toSorted()).toEqual(['avatarUrl', 'id', 'name'])
  })

  test('two likes at the same moment: the larger user id first', async () => {
    const [a, b] = [await otherUser(), await otherUser()]
    const post = await prisma.post.create({ data: { authorId: DANA, content: 'לייקים באותו רגע' } })
    created.posts.add(post.id)
    const at = new Date()
    await prisma.like.createMany({ data: [{ postId: post.id, userId: a.id, createdAt: at }, { postId: post.id, userId: b.id, createdAt: at }] })
    const ids = (await api.get(`/api/posts/${post.id}/likes`)).body.items.map((user: { id: string }) => user.id)
    expect(ids).toEqual([a.id, b.id].toSorted().toReversed())
  })

  test('at most 200 people', async () => {
    const post = await prisma.post.create({ data: { authorId: DANA, content: 'פוסט עם הרבה לייקים' } })
    created.posts.add(post.id)
    const people = await Promise.all(Array.from({ length: 201 }, () => otherUser()))
    await prisma.like.createMany({ data: people.map((person) => ({ postId: post.id, userId: person.id })) })
    expect((await api.get(`/api/posts/${post.id}/likes`)).body.items).toHaveLength(200)
  })

  test('a post without likes → an empty list, and an unknown post → 404', async () => {
    const post = await prisma.post.create({ data: { authorId: DANA, content: 'בלי לייקים' } })
    created.posts.add(post.id)
    expect((await api.get(`/api/posts/${post.id}/likes`)).body).toEqual({ items: [] })
    const missing = await api.get('/api/posts/no-such-post/likes')
    expect(missing.status).toBe(404)
    expect(missing.body.error.message).toBe('לא נמצא.')
  })
})
