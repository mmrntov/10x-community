// API tests for comments and likes (specs/stage-2.md). Need a seeded database.
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest'
import { prisma } from '../src/db.ts'
import { as, cleanUp, created, DANA, otherUser } from './helpers.ts'

afterAll(cleanUp)

let api: Awaited<ReturnType<typeof as>>
beforeAll(async () => {
  api = await as(DANA)
})

async function newPost(authorId = DANA) {
  const post = await prisma.post.create({ data: { authorId, content: 'פוסט לבדיקת תגובות ולייקים' } })
  created.posts.add(post.id)
  return post
}

describe('comments', () => {
  test('add a comment: 201 in the contract shape, trimmed, and it shows up last', async () => {
    const post = await newPost()
    const old = new Date(Date.now() - 60_000)
    await prisma.comment.create({ data: { postId: post.id, authorId: 'seed-u3', content: 'ישנה', createdAt: old } })
    const response = await api.post(`/api/posts/${post.id}/comments`).send({ content: '  חדשה \n' })
    expect(response.status).toBe(201)
    expect(response.body).toEqual({
      id: expect.any(String),
      postId: post.id,
      author: { id: DANA, name: 'דנה לוי', avatarUrl: '/avatars/u1.svg' },
      content: 'חדשה',
      createdAt: expect.any(String),
      editedAt: null,
    })
    const list = await api.get(`/api/posts/${post.id}/comments`)
    expect(list.status).toBe(200)
    expect(list.body.map((c: { content: string }) => c.content)).toEqual(['ישנה', 'חדשה'])
    expect((await api.get(`/api/posts/${post.id}`)).body.commentCount).toBe(2)
  })

  test('a post without comments → []', async () => {
    const post = await newPost()
    const response = await api.get(`/api/posts/${post.id}/comments`)
    expect(response.status).toBe(200)
    expect(response.body).toEqual([])
  })

  test.each([
    ['empty', { content: ' ' }, 'צריך לכתוב משהו.'],
    ['missing', {}, 'צריך לכתוב משהו.'],
    ['not text', { content: 42 }, 'צריך לכתוב משהו.'],
    ['over 1,000 characters', { content: 'א'.repeat(1001) }, 'אפשר לכתוב עד 1,000 תווים.'],
  ])('%s → 400 with the Hebrew message', async (_name, body, message) => {
    const post = await newPost()
    const response = await api.post(`/api/posts/${post.id}/comments`).send(body)
    expect(response.status).toBe(400)
    expect(response.body).toEqual({ error: { code: 'validation', message } })
    expect(await prisma.comment.count({ where: { postId: post.id } })).toBe(0)
  })

  test.each([
    ['an array', []],
    ['a string', 'text'],
    ['NUL', { content: 'a\u0000b' }],
    ['half an emoji', { content: 'a\ud800b' }],
  ])('%s → 400 bad_request', async (_name, body) => {
    const post = await newPost()
    const response = await api
      .post(`/api/posts/${post.id}/comments`)
      .set('content-type', 'application/json')
      .send(JSON.stringify(body))
    expect(response.status).toBe(400)
    expect(response.body).toEqual({ error: { code: 'bad_request', message: 'הבקשה לא תקינה.' } })
  })

  test('1,000 characters pass, counted after trimming', async () => {
    const post = await newPost()
    expect((await api.post(`/api/posts/${post.id}/comments`).send({ content: `  ${'א'.repeat(1000)} ` })).status).toBe(201)
  })

  test('an unknown post → 404 for reading and adding comments', async () => {
    expect((await api.get('/api/posts/no-such-post/comments')).status).toBe(404)
    expect((await api.post('/api/posts/no-such-post/comments').send({ content: 'x' })).status).toBe(404)
  })

  test('a post deleted between the check and the insert → 404, not 500', async () => {
    const spy = vi.spyOn(prisma.post, 'count').mockResolvedValueOnce(1)
    const response = await api.post('/api/posts/no-such-post/comments').send({ content: 'x' })
    spy.mockRestore()
    expect(response.status).toBe(404)
  })
})

describe('editing a comment (specs/extras.md)', () => {
  test("the comment's author changes it: 200, trimmed, editedAt set, and GET shows it", async () => {
    const post = await newPost()
    const { body } = await api.post(`/api/posts/${post.id}/comments`).send({ content: 'טעות' })
    const response = await api.patch(`/api/comments/${body.id}`).send({ content: '  תיקון \n' })
    expect(response.status).toBe(200)
    expect(response.body).toMatchObject({ id: body.id, content: 'תיקון', editedAt: expect.any(String) })
    const list = await api.get(`/api/posts/${post.id}/comments`)
    expect(list.body[0]).toMatchObject({ content: 'תיקון', editedAt: response.body.editedAt })
  })

  test('the same text: 200, and the comment is not marked as edited', async () => {
    const post = await newPost()
    const { body } = await api.post(`/api/posts/${post.id}/comments`).send({ content: 'אותו דבר' })
    const response = await api.patch(`/api/comments/${body.id}`).send({ content: ' אותו דבר ' })
    expect(response.status).toBe(200)
    expect(response.body).toMatchObject({ content: 'אותו דבר', editedAt: null })
  })

  test('empty, too long or not text → 400 with the same messages as a new comment', async () => {
    const post = await newPost()
    const { body } = await api.post(`/api/posts/${post.id}/comments`).send({ content: 'מקור' })
    const cases: [unknown, string][] = [
      [{ content: '   ' }, 'צריך לכתוב משהו.'],
      [{ content: 'א'.repeat(1001) }, 'אפשר לכתוב עד 1,000 תווים.'],
      [{}, 'צריך לכתוב משהו.'],
    ]
    for (const [sent, message] of cases) {
      const response = await api.patch(`/api/comments/${body.id}`).send(sent as object)
      expect(response.status).toBe(400)
      expect(response.body.error.message).toBe(message)
    }
    expect((await prisma.comment.findUniqueOrThrow({ where: { id: body.id } })).content).toBe('מקור')
  })

  test('an unknown comment, or one deleted before the change → 404', async () => {
    expect((await api.patch('/api/comments/no-such-comment').send({ content: 'x' })).status).toBe(404)
    const post = await newPost()
    const { body } = await api.post(`/api/posts/${post.id}/comments`).send({ content: 'תימחק' })
    expect((await api.delete(`/api/comments/${body.id}`)).status).toBe(204)
    expect((await api.patch(`/api/comments/${body.id}`).send({ content: 'מאוחר מדי' })).status).toBe(404)
  })
})

describe('deleting a comment (bonus)', () => {
  test("the comment's author can delete it: 204, then 404", async () => {
    const other = await otherUser()
    const post = await newPost(other.id)
    const { body } = await api.post(`/api/posts/${post.id}/comments`).send({ content: 'שלי' })
    expect((await api.delete(`/api/comments/${body.id}`)).status).toBe(204)
    expect((await api.delete(`/api/comments/${body.id}`)).status).toBe(404)
  })

  test("the post's author can delete someone else's comment", async () => {
    const other = await otherUser()
    const post = await newPost()
    const comment = await prisma.comment.create({ data: { postId: post.id, authorId: other.id, content: 'של אחר' } })
    expect((await api.delete(`/api/comments/${comment.id}`)).status).toBe(204)
    expect(await prisma.comment.count({ where: { id: comment.id } })).toBe(0)
  })

  test('anyone else → 403, and the comment stays', async () => {
    const other = await otherUser()
    const post = await newPost(other.id)
    const comment = await prisma.comment.create({ data: { postId: post.id, authorId: other.id, content: 'נשארת' } })
    const response = await api.delete(`/api/comments/${comment.id}`)
    expect(response.status).toBe(403)
    expect(response.body).toEqual({ error: { code: 'forbidden', message: 'אין לך הרשאה לעשות את זה.' } })
    expect(await prisma.comment.count({ where: { id: comment.id } })).toBe(1)
  })
})

describe('likes', () => {
  test('PUT twice counts once, DELETE twice removes once', async () => {
    const post = await newPost()
    await prisma.like.create({ data: { postId: post.id, userId: 'seed-u3' } })
    for (let i = 0; i < 2; i++) {
      const response = await api.put(`/api/posts/${post.id}/like`)
      expect(response.status).toBe(200)
      expect(response.body).toEqual({ likeCount: 2, likedByMe: true })
    }
    expect(await prisma.like.count({ where: { postId: post.id, userId: DANA } })).toBe(1)
    for (let i = 0; i < 2; i++) {
      const response = await api.delete(`/api/posts/${post.id}/like`)
      expect(response.status).toBe(200)
      expect(response.body).toEqual({ likeCount: 1, likedByMe: false })
    }
  })

  test('two likes at the same moment still count once', async () => {
    const post = await newPost()
    const responses = await Promise.all([1, 2, 3].map(() => api.put(`/api/posts/${post.id}/like`)))
    expect(responses.map((r) => r.status)).toEqual([200, 200, 200])
    expect(await prisma.like.count({ where: { postId: post.id } })).toBe(1)
  })

  test('the post shows likeCount and likedByMe', async () => {
    const post = await newPost()
    await api.put(`/api/posts/${post.id}/like`)
    const { body } = await api.get(`/api/posts/${post.id}`)
    expect(body).toMatchObject({ likeCount: 1, likedByMe: true })
  })

  test('an unknown post → 404 for PUT and DELETE', async () => {
    for (const method of ['put', 'delete'] as const) {
      const response = await api[method]('/api/posts/no-such-post/like')
      expect(response.status).toBe(404)
      expect(response.body.error.code).toBe('not_found')
    }
  })

  test('a post deleted between the check and the like → 404, not 500', async () => {
    const spy = vi.spyOn(prisma.post, 'count').mockResolvedValueOnce(1)
    const response = await api.put('/api/posts/no-such-post/like')
    spy.mockRestore()
    expect(response.status).toBe(404)
  })
})
