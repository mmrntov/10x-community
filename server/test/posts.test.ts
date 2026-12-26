// API tests for posts and users (specs/stage-2.md). Need a seeded database.
import request from 'supertest'
import { afterAll, describe, expect, test, vi } from 'vitest'
import { CURRENT_USER_ID } from '../src/currentUser.ts'
import { prisma } from '../src/db.ts'
import { app, cleanUp, created, otherUser } from './helpers.ts'

afterAll(cleanUp)

async function createPost(content: string) {
  const response = await request(app).post('/api/posts').send({ content })
  if (response.status === 201) created.posts.add(response.body.id)
  return response
}

describe('creating a post', () => {
  test('returns 201 with the post in the contract shape, trimmed', async () => {
    const response = await createPost('  \n פוסט של בדיקה \n ')
    expect(response.status).toBe(201)
    expect(response.body).toEqual({
      id: expect.any(String),
      author: { id: CURRENT_USER_ID, name: 'דנה לוי', avatarUrl: '/avatars/u1.svg' },
      content: 'פוסט של בדיקה',
      createdAt: expect.any(String),
      updatedAt: response.body.createdAt,
      likeCount: 0,
      commentCount: 0,
      likedByMe: false,
    })
  })

  test('the post is saved and can be read back', async () => {
    const { body } = await createPost('נשמר במסד')
    const response = await request(app).get(`/api/posts/${body.id}`)
    expect(response.status).toBe(200)
    expect(response.body).toEqual(body)
  })

  test.each([
    ['missing', {}],
    ['empty', { content: '' }],
    ['only spaces and new lines', { content: '  \n\t ' }],
    ['not text', { content: 42 }],
  ])('content %s → 400 "צריך לכתוב משהו."', async (_name, body) => {
    const response = await request(app).post('/api/posts').send(body)
    expect(response.status).toBe(400)
    expect(response.body).toEqual({ error: { code: 'validation', message: 'צריך לכתוב משהו.' } })
  })

  test.each([[[]], [[{ content: 'x' }]], ['"text"']])('a body that is not an object %j → 400 bad_request', async (body) => {
    const response = await request(app).post('/api/posts').set('content-type', 'application/json').send(JSON.stringify(body))
    expect(response.status).toBe(400)
    expect(response.body).toEqual({ error: { code: 'bad_request', message: 'הבקשה לא תקינה.' } })
  })

  test.each([['NUL', 'a\u0000b'], ['half an emoji', 'a\ud800b']])('%s → 400 bad_request, not 500', async (_name, content) => {
    const response = await request(app).post('/api/posts').send({ content })
    expect(response.status).toBe(400)
    expect(response.body).toEqual({ error: { code: 'bad_request', message: 'הבקשה לא תקינה.' } })
  })

  test('2,000 characters pass, 2,001 do not', async () => {
    expect((await createPost('א'.repeat(2000))).status).toBe(201)
    const response = await createPost('א'.repeat(2001))
    expect(response.status).toBe(400)
    expect(response.body.error.message).toBe('אפשר לכתוב עד 2,000 תווים.')
  })

  test('the length is counted after trimming', async () => {
    expect((await createPost(`  ${'ב'.repeat(2000)}  `)).status).toBe(201)
  })

  test('extra fields are ignored, and the author is always the current user', async () => {
    const other = await otherUser()
    const forged = await request(app)
      .post('/api/posts')
      .send({ content: 'ניסיון להתחזות', authorId: other.id, likeCount: 99, id: 'forged' })
    created.posts.add(forged.body.id)
    expect(forged.status).toBe(201)
    expect(forged.body.author.id).toBe(CURRENT_USER_ID)
    expect(forged.body.likeCount).toBe(0)
    expect(forged.body.id).not.toBe('forged')
  })
})

describe('reading posts', () => {
  test('an unknown post → 404', async () => {
    const response = await request(app).get('/api/posts/no-such-post')
    expect(response.status).toBe(404)
    expect(response.body).toEqual({ error: { code: 'not_found', message: 'לא נמצא.' } })
  })

  test('a seed post has its counts and likedByMe', async () => {
    const { body } = await request(app).get('/api/posts/seed-p1')
    expect(body.author.id).toBe('seed-u2')
    expect(body.commentCount).toBeGreaterThanOrEqual(6)
    expect(typeof body.likeCount).toBe('number')
    expect(typeof body.likedByMe).toBe('boolean')
  })

  test.each(['nonsense', '', Buffer.from('["x","y"]').toString('base64url'), Buffer.from('{}').toString('base64url')])(
    'a broken cursor %j → 400 bad_request',
    async (cursor) => {
      const response = await request(app).get('/api/posts').query({ cursor })
      expect(response.status).toBe(400)
      expect(response.body).toEqual({ error: { code: 'bad_request', message: 'הבקשה לא תקינה.' } })
    },
  )
})

describe('pages of the feed', () => {
  test('20 per page, newest first, no duplicates or gaps when posts are added or deleted between pages', async () => {
    // Times in the future, so these posts are always on top, whatever else is in the database.
    const base = Date.UTC(2100, 0, 1)
    const ids: string[] = []
    for (let i = 0; i < 25; i++) {
      const post = await prisma.post.create({
        data: { authorId: CURRENT_USER_ID, content: `דף ${i}`, createdAt: new Date(base + i * 1000) },
      })
      created.posts.add(post.id)
      ids.unshift(post.id) // newest first
    }

    const first = await request(app).get('/api/posts')
    expect(first.status).toBe(200)
    expect(first.body.items.map((p: { id: string }) => p.id)).toEqual(ids.slice(0, 20))
    expect(first.body.nextCursor).toEqual(expect.any(String))

    // Between pages: a new post on top, and the last post of the first page is deleted.
    const newer = await prisma.post.create({
      data: { authorId: CURRENT_USER_ID, content: 'חדש', createdAt: new Date(base + 60_000) },
    })
    created.posts.add(newer.id)
    await prisma.post.delete({ where: { id: ids[19] } })

    const second = await request(app).get('/api/posts').query({ cursor: first.body.nextCursor })
    expect(second.status).toBe(200)
    expect(second.body.items.slice(0, 5).map((p: { id: string }) => p.id)).toEqual(ids.slice(20))
    expect(second.body.items.map((p: { id: string }) => p.id)).not.toContain(newer.id)
  })

  test('the same time is ordered by the larger id first', async () => {
    const time = new Date(Date.UTC(2101, 0, 1))
    const prefix = `test-tie-${crypto.randomUUID()}`
    for (const id of [`${prefix}-a`, `${prefix}-b`]) {
      await prisma.post.create({ data: { id, authorId: CURRENT_USER_ID, content: id, createdAt: time } })
      created.posts.add(id)
    }
    const { body } = await request(app).get('/api/posts')
    expect(body.items.slice(0, 2).map((p: { id: string }) => p.id)).toEqual([`${prefix}-b`, `${prefix}-a`])
  })

  test('the last page has nextCursor null', async () => {
    let cursor: string | null | undefined
    let pages = 0
    do {
      const { body } = await request(app).get('/api/posts').query(cursor ? { cursor } : {})
      cursor = body.nextCursor
      pages++
    } while (cursor && pages < 100)
    expect(cursor).toBeNull()
  })
})

describe('editing and deleting', () => {
  test('the author edits: trimmed, updatedAt moves forward, and the post reads back edited', async () => {
    const past = new Date(Date.now() - 60_000)
    const before = await prisma.post.create({
      data: { authorId: CURRENT_USER_ID, content: 'לפני', createdAt: past, updatedAt: past },
    })
    created.posts.add(before.id)
    const { body } = await request(app).get(`/api/posts/${before.id}`)
    const response = await request(app).patch(`/api/posts/${body.id}`).send({ content: ' אחרי ' })
    expect(response.status).toBe(200)
    expect(response.body.content).toBe('אחרי')
    expect(response.body.createdAt).toBe(body.createdAt)
    expect(new Date(response.body.updatedAt).getTime()).toBeGreaterThan(new Date(body.createdAt).getTime())
    expect((await request(app).get(`/api/posts/${body.id}`)).body.content).toBe('אחרי')
  })

  test('an edit with empty content → 400, and the post is unchanged', async () => {
    const { body } = await createPost('נשאר')
    const response = await request(app).patch(`/api/posts/${body.id}`).send({ content: '   ' })
    expect(response.status).toBe(400)
    expect((await request(app).get(`/api/posts/${body.id}`)).body.content).toBe('נשאר')
  })

  test("someone else's post → 403 for edit and delete, and nothing changes", async () => {
    const other = await otherUser()
    const post = await prisma.post.create({ data: { authorId: other.id, content: 'של מישהו אחר' } })
    for (const response of [
      await request(app).patch(`/api/posts/${post.id}`).send({ content: 'שונה' }),
      await request(app).delete(`/api/posts/${post.id}`),
    ]) {
      expect(response.status).toBe(403)
      expect(response.body).toEqual({ error: { code: 'forbidden', message: 'אין לך הרשאה לעשות את זה.' } })
    }
    // 403 comes before 400, even with empty content.
    expect((await request(app).patch(`/api/posts/${post.id}`).send({ content: '' })).status).toBe(403)
    expect((await prisma.post.findUnique({ where: { id: post.id } }))?.content).toBe('של מישהו אחר')
  })

  test('an edit over 2,000 characters → 400', async () => {
    const { body } = await createPost('קצר')
    const response = await request(app).patch(`/api/posts/${body.id}`).send({ content: 'א'.repeat(2001) })
    expect(response.status).toBe(400)
    expect(response.body.error.message).toBe('אפשר לכתוב עד 2,000 תווים.')
  })

  test('a post deleted in the meantime → 404, not 500', async () => {
    const { body } = await createPost('נמחק בינתיים')
    expect((await request(app).delete(`/api/posts/${body.id}`)).status).toBe(204)
    expect((await request(app).delete(`/api/posts/${body.id}`)).status).toBe(404)
    expect((await request(app).patch(`/api/posts/${body.id}`).send({ content: 'x' })).status).toBe(404)
  })

  test('an unknown post → 404 for edit and delete', async () => {
    expect((await request(app).patch('/api/posts/no-such-post').send({ content: 'x' })).status).toBe(404)
    expect((await request(app).delete('/api/posts/no-such-post')).status).toBe(404)
  })

  test('delete → 204, then 404, and its comments and likes are gone', async () => {
    const { body } = await createPost('יימחק')
    await prisma.comment.create({ data: { postId: body.id, authorId: CURRENT_USER_ID, content: 'תגובה' } })
    await prisma.like.create({ data: { postId: body.id, userId: CURRENT_USER_ID } })
    const response = await request(app).delete(`/api/posts/${body.id}`)
    expect(response.status).toBe(204)
    expect(response.text).toBe('')
    expect((await request(app).get(`/api/posts/${body.id}`)).status).toBe(404)
    expect(await prisma.comment.count({ where: { postId: body.id } })).toBe(0)
    expect(await prisma.like.count({ where: { postId: body.id } })).toBe(0)
  })
})

describe('users', () => {
  test('GET /api/me is the current user, without postCount', async () => {
    const response = await request(app).get('/api/me')
    expect(response.status).toBe(200)
    expect(response.body).toEqual({
      id: CURRENT_USER_ID,
      name: 'דנה לוי',
      avatarUrl: '/avatars/u1.svg',
      bio: 'מפתחת Frontend, לומדת לבנות עם AI.',
    })
  })

  test('GET /api/users/:id has bio and postCount', async () => {
    const response = await request(app).get('/api/users/seed-u4')
    expect(response.status).toBe(200)
    expect(response.body).toEqual({
      id: 'seed-u4',
      name: 'מיכל אברהם',
      avatarUrl: '/avatars/u4.svg',
      bio: 'עוד לא פרסמתי כלום, אבל אני קוראת הכול.',
      postCount: 0,
    })
  })

  test("a user's posts are only theirs, newest first", async () => {
    const response = await request(app).get('/api/users/seed-u3/posts')
    expect(response.status).toBe(200)
    const items: { author: { id: string }; createdAt: string }[] = response.body.items
    expect(items.length).toBeGreaterThan(0)
    expect(items.every((p) => p.author.id === 'seed-u3')).toBe(true)
    const times = items.map((p) => p.createdAt)
    expect(times).toEqual([...times].sort().reverse())
  })

  test("a user's pages stay that user's, and a broken cursor → 400", async () => {
    const other = await otherUser()
    const base = Date.UTC(2102, 0, 1)
    for (let i = 0; i < 22; i++) {
      await prisma.post.create({ data: { authorId: other.id, content: `${i}`, createdAt: new Date(base + i * 1000) } })
    }
    const first = await request(app).get(`/api/users/${other.id}/posts`)
    expect(first.body.items).toHaveLength(20)
    const second = await request(app).get(`/api/users/${other.id}/posts`).query({ cursor: first.body.nextCursor })
    expect(second.body.items.map((p: { content: string }) => p.content)).toEqual(['1', '0'])
    expect(second.body.nextCursor).toBeNull()
    const broken = await request(app).get(`/api/users/${other.id}/posts`).query({ cursor: 'nonsense' })
    expect(broken.status).toBe(400)
  })

  test('an unknown user → 404 for the profile and its posts', async () => {
    expect((await request(app).get('/api/users/no-such-user')).status).toBe(404)
    expect((await request(app).get('/api/users/no-such-user/posts')).status).toBe(404)
  })
})

describe('database errors', () => {
  test('→ 500 with the general message only, details go to the log', async () => {
    const secret = `${['postgres', 'ql://'].join('')}user:secret@db.example/app`
    const spy = vi.spyOn(prisma.post, 'findMany').mockRejectedValueOnce(new Error(`Can't reach ${secret}`))
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    const response = await request(app).get('/api/posts')
    expect(response.status).toBe(500)
    expect(response.body).toEqual({ error: { code: 'server_error', message: 'משהו השתבש. נסה שוב.' } })
    expect(response.text).not.toContain('secret')
    expect(log).toHaveBeenCalled()
    spy.mockRestore()
    log.mockRestore()
  })
})
