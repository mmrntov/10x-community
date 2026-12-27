// A picture in a post, by link (specs/extras.md, section 3). Needs a seeded database.
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { prisma } from '../src/db.ts'
import { as, cleanUp, created, DANA } from './helpers.ts'

afterAll(cleanUp)

const IMAGE = 'https://images.example.com/cat.png'
const NOT_HTTPS = 'קישור התמונה צריך להתחיל ב-https://.'
let api: Awaited<ReturnType<typeof as>>
beforeAll(async () => {
  api = await as(DANA)
})

async function post(body: object) {
  const response = await api.post('/api/posts').send({ content: 'פוסט עם תמונה', ...body })
  if (response.status === 201) created.posts.add(response.body.id)
  return response
}

describe('creating a post with a picture', () => {
  test('a valid https:// link is saved and comes back, trimmed', async () => {
    const response = await post({ imageUrl: `  ${IMAGE} ` })
    expect(response.status).toBe(201)
    expect(response.body.imageUrl).toBe(IMAGE)
    expect((await api.get(`/api/posts/${response.body.id}`)).body.imageUrl).toBe(IMAGE)
  })

  test('"", null or no field → no picture', async () => {
    for (const body of [{ imageUrl: '' }, { imageUrl: '   ' }, { imageUrl: null }, {}]) {
      const response = await post(body)
      expect(response.status).toBe(201)
      expect(response.body.imageUrl).toBeNull()
    }
  })

  test.each([
    ['http://', 'http://images.example.com/cat.png', NOT_HTTPS],
    ['https:// alone', 'https://', NOT_HTTPS],
    ['an address new URL refuses', 'https://exa mple.com/a.png', NOT_HTTPS],
    ['javascript:', 'javascript:alert(1)', NOT_HTTPS],
    ['a number', 5, NOT_HTTPS],
    ['a line break inside', 'https://exa\nmple.com/a.png', NOT_HTTPS],
    ['a space inside', 'https://example.com/a b.png', NOT_HTTPS],
    ['501 characters', `https://a.example.com/${'a'.repeat(501 - 22)}`, 'קישור התמונה יכול להיות עד 500 תווים.'],
  ])('%s → 400 with its message, and no post', async (_name, imageUrl, message) => {
    const before = await prisma.post.count({ where: { authorId: DANA } })
    const response = await post({ imageUrl })
    expect(response.status).toBe(400)
    expect(response.body).toEqual({ error: { code: 'validation', message } })
    expect(await prisma.post.count({ where: { authorId: DANA } })).toBe(before)
  })

  test('exactly 500 characters is fine, and a half emoji is a bad request', async () => {
    const long = `https://a.example.com/${'a'.repeat(500 - 22)}`
    expect(long).toHaveLength(500)
    expect((await post({ imageUrl: long })).status).toBe(201)
    expect((await post({ imageUrl: `${IMAGE}?x=\uD83D` })).body.error.code).toBe('bad_request')
  })
})

describe('editing the picture', () => {
  test('a new link replaces it, "" removes it, and no field keeps it', async () => {
    const { body } = await post({ imageUrl: IMAGE })
    const other = 'https://images.example.com/dog.png'
    expect((await api.patch(`/api/posts/${body.id}`).send({ content: 'פוסט עם תמונה', imageUrl: other })).body.imageUrl).toBe(other)
    expect((await api.patch(`/api/posts/${body.id}`).send({ content: 'טקסט חדש' })).body.imageUrl).toBe(other)
    const removed = await api.patch(`/api/posts/${body.id}`).send({ content: 'טקסט חדש', imageUrl: '' })
    expect(removed.body.imageUrl).toBeNull()
  })

  test('a change of the picture alone is an edit: updatedAt moves', async () => {
    const { body } = await post({})
    await new Promise((resolve) => setTimeout(resolve, 5))
    const changed = await api.patch(`/api/posts/${body.id}`).send({ content: 'פוסט עם תמונה', imageUrl: IMAGE })
    expect(new Date(changed.body.updatedAt).getTime()).toBeGreaterThan(new Date(body.createdAt).getTime())
  })

  test('a bad link in an edit → 400, and the picture stays', async () => {
    const { body } = await post({ imageUrl: IMAGE })
    const response = await api.patch(`/api/posts/${body.id}`).send({ content: 'x', imageUrl: 'http://x.example.com/a.png' })
    expect(response.status).toBe(400)
    expect((await prisma.post.findUniqueOrThrow({ where: { id: body.id } })).imageUrl).toBe(IMAGE)
  })
})
