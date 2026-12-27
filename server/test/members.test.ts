// The members page (specs/extras.md, section 1). Needs a seeded database.
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { prisma } from '../src/db.ts'
import { as, cleanUp, created, DANA } from './helpers.ts'

afterAll(cleanUp)

type Member = { id: string; name: string; followedByMe: boolean }
let api: Awaited<ReturnType<typeof as>>
beforeAll(async () => {
  api = await as(DANA)
})

async function member(name: string, extra: object = {}) {
  const user = await prisma.user.create({ data: { id: `test-${randomUUID()}`, name, ...extra } })
  created.users.add(user.id)
  return user
}

describe('GET /api/users', () => {
  test('by name: Hebrew first, capitals and small letters together. Only the five public fields', async () => {
    const people = [await member('bob'), await member('Alice'), await member('אורי')]
    const response = await api.get('/api/users')
    expect(response.status).toBe(200)
    const ours = response.body.items.filter((item: Member) => people.some((person) => person.id === item.id))
    expect(ours.map((item: Member) => item.name)).toEqual(['אורי', 'Alice', 'bob'])
    for (const item of response.body.items) {
      expect(Object.keys(item).toSorted()).toEqual(['avatarUrl', 'bio', 'followedByMe', 'id', 'name'])
    }
  })

  test('the same name, in capitals or small letters: by id', async () => {
    const twins = [await member('dana'), await member('Dana')]
    const ids = (await api.get('/api/users')).body.items.map((item: Member) => item.id).filter((id: string) => twins.some((twin) => twin.id === id))
    expect(ids).toEqual(twins.map((twin) => twin.id).toSorted())
  })

  test('no email, Google or sign-in details, even for a member who has them', async () => {
    const secretish = await member('עם פרטים', {
      email: `${randomUUID()}@example.com`, googleSub: randomUUID(), googleEmail: `${randomUUID()}@example.com`, passwordHash: 'not-a-real-hash',
    })
    const text = JSON.stringify((await api.get('/api/users')).body)
    expect(text).toContain(secretish.id)
    for (const value of [secretish.email, secretish.googleSub, secretish.googleEmail, secretish.passwordHash]) expect(text).not.toContain(value)
  })

  test('followedByMe is true only for people I follow, and I am in the list', async () => {
    const [followed, other] = [await member('נעקב'), await member('לא נעקב')]
    await prisma.follow.create({ data: { followerId: DANA, followingId: followed.id } })
    const items: Member[] = (await api.get('/api/users')).body.items
    expect(items.find((item) => item.id === followed.id)?.followedByMe).toBe(true)
    expect(items.find((item) => item.id === other.id)?.followedByMe).toBe(false)
    expect(items.some((item) => item.id === DANA)).toBe(true)
  })
})
