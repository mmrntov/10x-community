// The permissions table in specs/stage-3.md: every row has a test here (sign-up and sign-in: auth.test.ts).
import { randomBytes, randomUUID } from 'node:crypto'
import { SignJWT } from 'jose'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { hashPassword } from '../src/auth/passwords.ts'
import { issueToken } from '../src/auth/tokens.ts'
import { prisma } from '../src/db.ts'
import { app, as, cleanUp, created, otherUser, tokenFor } from './helpers.ts'

afterAll(cleanUp)

// Two members: the author of the test content, and someone else.
let author: { id: string }
let stranger: { id: string }
let post: { id: string }
let comment: { id: string }
beforeAll(async () => {
  author = await otherUser()
  stranger = await otherUser()
  post = await prisma.post.create({ data: { authorId: author.id, content: 'פוסט לבדיקת הרשאות' } })
  created.posts.add(post.id)
  comment = await prisma.comment.create({ data: { postId: post.id, authorId: author.id, content: 'תגובה' } })
})

// Only rows this file can touch: other test files run at the same time and add their own.
const counts = async () =>
  Promise.all([
    prisma.post.count({ where: { authorId: { in: [author.id, stranger.id] } } }),
    prisma.post.count({ where: { content: 'אורח' } }),
    prisma.comment.count({ where: { postId: post.id } }),
    prisma.like.count({ where: { postId: post.id } }),
    prisma.follow.count({ where: { followingId: { in: [author.id, stranger.id] } } }),
  ])

/** Every endpoint that needs a token. Paths use the test post, comment and user. */
const endpoints = () => [
  ['POST', '/api/auth/logout'],
  ['GET', '/api/me'],
  ['PATCH', '/api/me', { name: 'אורח' }],
  ['PUT', '/api/me/password', { currentPassword: 'x-x-x-x-x', newPassword: 'y-y-y-y-y-y' }],
  ['GET', '/api/posts'],
  ['GET', `/api/posts/${post.id}`],
  ['GET', `/api/posts/${post.id}/comments`],
  ['GET', `/api/posts/${post.id}/likes`],
  ['GET', '/api/users'],
  ['GET', `/api/users/${author.id}`],
  ['GET', `/api/users/${author.id}/posts`],
  ['POST', '/api/posts', { content: 'אורח' }],
  ['PATCH', `/api/posts/${post.id}`, { content: 'אורח' }],
  ['DELETE', `/api/posts/${post.id}`],
  ['POST', `/api/posts/${post.id}/comments`, { content: 'אורח' }],
  ['DELETE', `/api/comments/${comment.id}`],
  ['PATCH', `/api/comments/${comment.id}`, { content: 'אורח' }],
  ['PUT', `/api/posts/${post.id}/like`],
  ['DELETE', `/api/posts/${post.id}/like`],
  ['PUT', `/api/users/${author.id}/follow`],
  ['DELETE', `/api/users/${author.id}/follow`],
  ['GET', '/api/feed/following'],
  ['GET', '/api/no-such-address'],
] as const

function send(method: string, path: string, body?: object, token?: string) {
  const call = request(app)[method.toLowerCase() as 'get'](path)
  if (token !== undefined) call.set('authorization', token)
  return body ? call.send(body) : call
}

describe('guest: no token', () => {
  test('every endpoint → 401 unauthorized, and nothing in the database changes', async () => {
    const before = await counts()
    for (const [method, path, body] of endpoints()) {
      const response = await send(method, path, body)
      expect(response.status, `${method} ${path}`).toBe(401)
      expect(response.body).toEqual({ error: { code: 'unauthorized', message: 'צריך להתחבר.' } })
    }
    expect(await counts()).toEqual(before)
    expect((await prisma.post.findUniqueOrThrow({ where: { id: post.id } })).content).toBe('פוסט לבדיקת הרשאות')
    expect(await prisma.comment.findUniqueOrThrow({ where: { id: comment.id } })).toMatchObject({ content: 'תגובה', editedAt: null })
  })
})

describe('a token that is not valid → 401', () => {
  const sign = (secret: Uint8Array, claims: Record<string, unknown> = {}, options: { exp?: number; iss?: string; aud?: string; sub?: string } = {}) =>
    new SignJWT({ ver: 0, ...claims })
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject(options.sub ?? author.id)
      .setJti(randomUUID())
      .setIssuer(options.iss ?? 'rshet-10x')
      .setAudience(options.aud ?? 'rshet-10x')
      .setIssuedAt()
      .setExpirationTime(options.exp ?? '1h')
      .sign(secret)
  const realKey = () => new TextEncoder().encode(process.env.JWT_SECRET)
  const base64url = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url')

  const cases: [string, () => Promise<string>][] = [
    ['one character changed in the middle', async () => {
      const token = await tokenFor(author.id)
      const middle = Math.floor(token.length / 2)
      return token.slice(0, middle) + (token[middle] === 'A' ? 'B' : 'A') + token.slice(middle + 1)
    }],
    ['expired', () => sign(realKey(), {}, { exp: Math.floor(Date.now() / 1000) - 10 })],
    ['alg "none"', async () => `${base64url({ alg: 'none', typ: 'JWT' })}.${base64url({ sub: author.id, ver: 0, jti: 'x', iss: 'rshet-10x', aud: 'rshet-10x', iat: 1, exp: 9999999999 })}.`],
    ['signed with another key', () => sign(randomBytes(32))],
    ['another issuer', () => sign(realKey(), {}, { iss: 'someone-else' })],
    ['another audience', () => sign(realKey(), {}, { aud: 'someone-else' })],
    ['a user that does not exist', () => sign(realKey(), {}, { sub: `test-${randomUUID()}` })],
    ['an old token version (after a password change)', () => sign(realKey(), { ver: -1 })],
  ]
  test.each(cases)('%s', async (_name, makeToken) => {
    const response = await request(app).get('/api/me').set('authorization', `Bearer ${await makeToken()}`)
    expect(response.status).toBe(401)
    expect(response.body.error.code).toBe('unauthorized')
  })

  test('only the Authorization header counts: no "Bearer", an address parameter or a cookie → 401', async () => {
    const token = await tokenFor(author.id)
    expect((await request(app).get('/api/me').set('authorization', token)).status).toBe(401)
    expect((await request(app).get('/api/me').set('authorization', `Basic ${token}`)).status).toBe(401)
    expect((await request(app).get(`/api/me?token=${token}`)).status).toBe(401)
    expect((await request(app).get('/api/me').set('cookie', `token=${token}`)).status).toBe(401)
    expect((await request(app).get('/api/me').set('authorization', `Bearer ${token}`)).status).toBe(200)
  })

  test('a token made by the server for a user is accepted', async () => {
    const user = await prisma.user.findUniqueOrThrow({ where: { id: stranger.id } })
    const response = await request(app).get('/api/me').set('authorization', `Bearer ${await issueToken(user)}`)
    expect(response.body.id).toBe(stranger.id)
  })
})

describe('another member', () => {
  test('me is the token\'s user', async () => {
    expect((await (await as(stranger.id)).get('/api/me')).body.id).toBe(stranger.id)
  })

  test('another member cannot edit or delete a post: 403, and the post stays', async () => {
    const api = await as(stranger.id)
    for (const response of [await api.patch(`/api/posts/${post.id}`).send({ content: 'שונה' }), await api.delete(`/api/posts/${post.id}`)]) {
      expect(response.status).toBe(403)
      expect(response.body.error.code).toBe('forbidden')
    }
    expect((await prisma.post.findUniqueOrThrow({ where: { id: post.id } })).content).toBe('פוסט לבדיקת הרשאות')
  })

  test("only the author changes a post's image: 403, and it is not added or removed", async () => {
    const api = await as(stranger.id)
    // A bad link gets 403 too, not 400: nobody learns whether it was valid for a post they may not edit.
    for (const imageUrl of ['https://images.example.com/x.png', '', 'http://x']) {
      const response = await api.patch(`/api/posts/${post.id}`).send({ content: 'פוסט לבדיקת הרשאות', imageUrl })
      expect(response.status).toBe(403)
    }
    expect((await prisma.post.findUniqueOrThrow({ where: { id: post.id } })).imageUrl).toBeNull()
    expect((await api.patch('/api/posts/no-such-post').send({ content: 'x', imageUrl: 'http://x' })).status).toBe(404)
  })

  test("only the comment's author edits a comment: 403 for another member and for the post's author", async () => {
    const own = await prisma.comment.create({ data: { postId: post.id, authorId: stranger.id, content: 'של הזר' } })
    // The post's author may delete this comment, but not change it. An empty text still gets 403, not 400.
    for (const body of [{ content: 'שונה' }, { content: '' }]) {
      const response = await (await as(author.id)).patch(`/api/comments/${own.id}`).send(body)
      expect(response.status).toBe(403)
      expect(response.body.error.code).toBe('forbidden')
    }
    for (const body of [{ content: 'שונה' }, { content: '' }]) {
      expect((await (await as(stranger.id)).patch(`/api/comments/${comment.id}`).send(body)).status).toBe(403)
    }
    expect((await prisma.comment.findUniqueOrThrow({ where: { id: own.id } })).content).toBe('של הזר')
    expect((await prisma.comment.findUniqueOrThrow({ where: { id: comment.id } })).content).toBe('תגובה')
    expect((await (await as(stranger.id)).patch(`/api/comments/${own.id}`).send({ content: 'שלי' })).status).toBe(200)
  })

  test("only the comment's or the post's author deletes a comment", async () => {
    const response = await (await as(stranger.id)).delete(`/api/comments/${comment.id}`)
    expect(response.status).toBe(403)
    expect(await prisma.comment.count({ where: { id: comment.id } })).toBe(1)
    const own = await prisma.comment.create({ data: { postId: post.id, authorId: stranger.id, content: 'שלי' } })
    expect((await (await as(stranger.id)).delete(`/api/comments/${own.id}`)).status).toBe(204)
    const theirs = await prisma.comment.create({ data: { postId: post.id, authorId: stranger.id, content: 'על הפוסט שלו' } })
    expect((await (await as(author.id)).delete(`/api/comments/${theirs.id}`)).status).toBe(204)
  })

  test('an id in the body is ignored: only the token\'s user changes, for the profile and the password', async () => {
    const api = await as(stranger.id)
    const response = await api.patch('/api/me').send({ id: author.id, name: 'ניסיון', email: 'x@example.com', passwordHash: 'x' })
    expect(response.body.id).toBe(stranger.id)
    const theirs = await prisma.user.findUniqueOrThrow({ where: { id: author.id } })
    expect(theirs.name).toBe('משתמש בדיקה')
    const mine = await prisma.user.findUniqueOrThrow({ where: { id: stranger.id } })
    expect(mine.email).toBeNull()
    expect(mine.passwordHash).toBeNull()
    // A real password change, with the author's id in the body: only the stranger's password changes.
    await prisma.user.update({ where: { id: stranger.id }, data: { passwordHash: await hashPassword('strangers-made-up-password') } })
    const change = await api.put('/api/me/password').send({ id: author.id, currentPassword: 'strangers-made-up-password', newPassword: 'a-new-made-up-password' })
    expect(change.status).toBe(200)
    const after = await prisma.user.findUniqueOrThrow({ where: { id: author.id } })
    expect([after.passwordHash, after.tokenVersion]).toEqual([theirs.passwordHash, theirs.tokenVersion])
    expect((await prisma.user.findUniqueOrThrow({ where: { id: stranger.id } })).tokenVersion).toBe(mine.tokenVersion + 1)
  })

  test("the author is the token's user: an authorId in the body is ignored, for posts and comments", async () => {
    const api = await as(stranger.id)
    const created1 = await api.post('/api/posts').send({ content: 'ניסיון', authorId: author.id })
    created.posts.add(created1.body.id)
    expect(created1.body.author.id).toBe(stranger.id)
    const reply = await api.post(`/api/posts/${post.id}/comments`).send({ content: 'ניסיון', authorId: author.id })
    expect(reply.body.author.id).toBe(stranger.id)
  })

  test("a follow is the token's user's: a followerId in the body changes nothing for that user", async () => {
    await (await as(stranger.id)).put(`/api/users/${author.id}/follow`).send({ followerId: author.id, followingId: stranger.id })
    expect(await prisma.follow.count({ where: { followerId: stranger.id, followingId: author.id } })).toBe(1)
    expect(await prisma.follow.count({ where: { followerId: author.id } })).toBe(0)
    await prisma.follow.create({ data: { followerId: author.id, followingId: stranger.id } })
    await (await as(stranger.id)).delete(`/api/users/${author.id}/follow`).send({ followerId: author.id })
    expect(await prisma.follow.count({ where: { followerId: author.id, followingId: stranger.id } })).toBe(1)
  })

  test("the following feed is the token's user", async () => {
    // The stranger follows the author; the author follows only the stranger, who has no posts.
    await (await as(stranger.id)).put(`/api/users/${author.id}/follow`)
    await prisma.follow.createMany({ data: [{ followerId: author.id, followingId: stranger.id }], skipDuplicates: true })
    const strangersFeed = await (await as(stranger.id)).get('/api/feed/following')
    expect(strangersFeed.body.items.map((p: { id: string }) => p.id)).toContain(post.id)
    // The author asks for the stranger's Feed by every name that could be in a request: still the author's own.
    const authorsFeed = await (await as(author.id)).get('/api/feed/following').query({ userId: stranger.id, followerId: stranger.id })
    expect(authorsFeed.status).toBe(200)
    expect(authorsFeed.body.items.map((p: { id: string }) => p.id)).not.toContain(post.id)
    expect(authorsFeed.body.items.every((p: { author: { id: string } }) => p.author.id === stranger.id)).toBe(true)
  })

  test("a like is the token's user's: a userId in the body changes nothing for that user", async () => {
    await (await as(stranger.id)).put(`/api/posts/${post.id}/like`).send({ userId: author.id })
    expect(await prisma.like.count({ where: { postId: post.id, userId: author.id } })).toBe(0)
    expect(await prisma.like.count({ where: { postId: post.id, userId: stranger.id } })).toBe(1)
    await prisma.like.create({ data: { postId: post.id, userId: author.id } })
    await (await as(stranger.id)).delete(`/api/posts/${post.id}/like`).send({ userId: author.id })
    expect(await prisma.like.count({ where: { postId: post.id, userId: author.id } })).toBe(1)
  })
})
