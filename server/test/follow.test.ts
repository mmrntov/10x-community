// Follow, Unfollow and the personal Feed (specs/stage-3.md).
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { prisma } from '../src/db.ts'
import { as, cleanUp, created, otherUser } from './helpers.ts'

afterAll(cleanUp)

let me: { id: string }
let writer: { id: string }
let api: Awaited<ReturnType<typeof as>>
beforeAll(async () => {
  me = await otherUser()
  writer = await otherUser()
  api = await as(me.id)
})

// In the past, so these posts never push other test files' posts off the top of the general Feed.
async function postBy(authorId: string, content: string, minutesAgo = 0) {
  const post = await prisma.post.create({ data: { authorId, content, createdAt: new Date(Date.UTC(2001, 0, 1) - minutesAgo * 60_000) } })
  created.posts.add(post.id)
  return post
}

describe('following', () => {
  test('PUT follows: the counts and followedByMe change, on the profile and in /api/me', async () => {
    const response = await api.put(`/api/users/${writer.id}/follow`)
    expect(response.status).toBe(200)
    expect(response.body).toEqual({ followerCount: 1, followedByMe: true })
    const profile = await api.get(`/api/users/${writer.id}`)
    expect(profile.body).toMatchObject({ followerCount: 1, followingCount: 0, followedByMe: true })
    expect((await api.get(`/api/users/${me.id}`)).body).toMatchObject({ followingCount: 1, followedByMe: false })
    expect((await api.get('/api/me')).body.followingCount).toBe(1)
    await api.delete(`/api/users/${writer.id}/follow`)
  })

  test('following twice, even at the same moment, is one follow; DELETE twice is the same answer', async () => {
    const results = await Promise.all([1, 2, 3].map(() => api.put(`/api/users/${writer.id}/follow`)))
    expect(results.map((r) => r.status)).toEqual([200, 200, 200])
    expect(await prisma.follow.count({ where: { followerId: me.id, followingId: writer.id } })).toBe(1)
    for (let i = 0; i < 2; i++) {
      const response = await api.delete(`/api/users/${writer.id}/follow`)
      expect(response.status).toBe(200)
      expect(response.body).toEqual({ followerCount: 0, followedByMe: false })
    }
  })

  test('following yourself → 400 with the message, and no row', async () => {
    const response = await api.put(`/api/users/${me.id}/follow`)
    expect(response.status).toBe(400)
    expect(response.body).toEqual({ error: { code: 'validation', message: 'אי אפשר לעקוב אחרי עצמך.' } })
    expect(await prisma.follow.count({ where: { followerId: me.id, followingId: me.id } })).toBe(0)
  })

  test('the database itself refuses a self-follow', async () => {
    await expect(prisma.follow.create({ data: { followerId: me.id, followingId: me.id } })).rejects.toThrow()
  })

  test('an unknown user → 404 for PUT and DELETE', async () => {
    expect((await api.put('/api/users/no-such-user/follow')).status).toBe(404)
    expect((await api.delete('/api/users/no-such-user/follow')).status).toBe(404)
  })
})

describe('the personal Feed', () => {
  test('following nobody: an empty page', async () => {
    const lonely = await otherUser()
    const response = await (await as(lonely.id)).get('/api/feed/following')
    expect(response.status).toBe(200)
    expect(response.body).toEqual({ items: [], nextCursor: null })
  })

  test('after Follow the posts appear, newest first, without mine; after Unfollow they go', async () => {
    const reader = await otherUser()
    const reading = await as(reader.id)
    const older = await postBy(writer.id, 'ישן', 10)
    const newer = await postBy(writer.id, 'חדש', 0)
    await postBy(reader.id, 'שלי', 5)
    await reading.put(`/api/users/${writer.id}/follow`)
    const feed = await reading.get('/api/feed/following')
    expect(feed.body.items.map((p: { id: string }) => p.id)).toEqual([newer.id, older.id])
    expect(feed.body.items[0]).toMatchObject({ author: { id: writer.id }, likeCount: 0, likedByMe: false })
    await reading.delete(`/api/users/${writer.id}/follow`)
    expect((await reading.get('/api/feed/following')).body.items).toEqual([])
  })

  test('20 a page; after Unfollow, the next page has none of that user', async () => {
    const reader = await otherUser()
    const reading = await as(reader.id)
    const other = await otherUser()
    for (let i = 0; i < 22; i++) await postBy(writer.id, `ד${i}`, 100 + i)
    for (let i = 0; i < 3; i++) await postBy(other.id, `א${i}`, 200 + i)
    await reading.put(`/api/users/${writer.id}/follow`)
    await reading.put(`/api/users/${other.id}/follow`)
    const first = await reading.get('/api/feed/following')
    expect(first.body.items).toHaveLength(20)
    await reading.delete(`/api/users/${writer.id}/follow`)
    const second = await reading.get('/api/feed/following').query({ cursor: first.body.nextCursor })
    expect(second.body.items.every((p: { author: { id: string } }) => p.author.id === other.id)).toBe(true)
    expect(second.body.items).toHaveLength(3)
  })

  test('a broken cursor → 400', async () => {
    expect((await api.get('/api/feed/following').query({ cursor: 'nonsense' })).status).toBe(400)
  })
})
