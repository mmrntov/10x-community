// Editing my profile and changing my password (specs/stage-3.md). Made-up details only.
import { decodeJwt } from 'jose'
import request from 'supertest'
import { afterAll, describe, expect, test } from 'vitest'
import { createApp } from '../src/app.ts'
import { prisma } from '../src/db.ts'
import { apiRouters, publicRouters } from '../src/routes/index.ts'
import { app, cleanUp, created, fakeEmail, newInvite, tokenFor } from './helpers.ts'

afterAll(cleanUp)

const PASSWORD = 'a-made-up-test-password'

/** A fresh app (with its own attempt counters) and a new member with a password. */
async function member(memberApp = createApp({ publicRouters, routers: apiRouters })) {
  const app = memberApp
  const invite = await newInvite()
  const email = fakeEmail()
  const response = await request(app).post('/api/auth/register').send({ name: 'חבר בדיקה', email, password: PASSWORD, inviteCode: invite.code })
  created.users.add(response.body.user.id)
  const token: string = response.body.token
  const as = (t = token) => ({
    patch: (body: object) => request(app).patch('/api/me').set('authorization', `Bearer ${t}`).send(body),
    password: (body: object) => request(app).put('/api/me/password').set('authorization', `Bearer ${t}`).send(body),
    me: () => request(app).get('/api/me').set('authorization', `Bearer ${t}`),
  })
  return { app, email, token, id: response.body.user.id as string, as }
}

describe('editing my profile', () => {
  test('name, picture and bio are saved, trimmed, and returned', async () => {
    const { as, id } = await member()
    const response = await as().patch({ name: '  שם חדש ', avatarUrl: ' https://example.com/me.png ', bio: '  תיאור קצר  ' })
    expect(response.status).toBe(200)
    expect(response.body).toMatchObject({ id, name: 'שם חדש', avatarUrl: 'https://example.com/me.png', bio: 'תיאור קצר' })
    expect((await as().me()).body.name).toBe('שם חדש')
  })

  test('only the fields sent change; an empty bio or picture is saved as nothing', async () => {
    const { as } = await member()
    await as().patch({ bio: 'משהו', avatarUrl: 'https://example.com/a.png' })
    const response = await as().patch({ bio: '  ', avatarUrl: '' })
    expect(response.body).toMatchObject({ name: 'חבר בדיקה', bio: null, avatarUrl: null })
  })

  test.each([
    ['an empty name', { name: '  ' }, 'צריך לכתוב שם.'],
    ['a name over 60 characters', { name: 'א'.repeat(61) }, 'השם יכול להיות עד 60 תווים.'],
    ['a bio over 300 characters', { bio: 'א'.repeat(301) }, 'התיאור יכול להיות עד 300 תווים.'],
    ['a javascript: picture', { avatarUrl: 'javascript:alert(1)' }, 'קישור התמונה צריך להתחיל ב-https://.'],
    ['an http:// picture', { avatarUrl: 'http://example.com/me.png' }, 'קישור התמונה צריך להתחיל ב-https://.'],
    ['a data: picture', { avatarUrl: 'data:image/png;base64,AAAA' }, 'קישור התמונה צריך להתחיל ב-https://.'],
    ['a picture over 500 characters', { avatarUrl: `https://example.com/${'a'.repeat(490)}` }, 'קישור התמונה צריך להתחיל ב-https://.'],
    ['a seed-style picture of someone else', { avatarUrl: '/avatars/u2.svg' }, 'קישור התמונה צריך להתחיל ב-https://.'],
  ])('%s → 400 with the message, and nothing changes', async (_name, body, message) => {
    const { as } = await member()
    const response = await as().patch(body)
    expect(response.status).toBe(400)
    expect(response.body.error.message).toBe(message)
    expect((await as().me()).body).toMatchObject({ name: 'חבר בדיקה', bio: null, avatarUrl: null })
  })

  test('a seed user can save the form with the picture they already have', async () => {
    const user = await prisma.user.create({ data: { name: 'עם תמונה ישנה', avatarUrl: '/avatars/u1.svg', id: `test-${crypto.randomUUID()}` } })
    created.users.add(user.id)
    const response = await request(app).patch('/api/me').set('authorization', `Bearer ${await tokenFor(user.id)}`).send({ name: 'שם חדש', avatarUrl: '/avatars/u1.svg' })
    expect(response.status).toBe(200)
    expect(response.body.avatarUrl).toBe('/avatars/u1.svg')
  })
})

describe('changing my password (bonus)', () => {
  test('the current password is needed; the new one works, the old one and old tokens do not', async () => {
    const { app, email, token, as } = await member()
    const response = await as().password({ currentPassword: PASSWORD, newPassword: 'a-new-made-up-password' })
    expect(response.status).toBe(200)
    expect(response.body).toEqual({ token: expect.any(String) })
    expect(decodeJwt(response.body.token).ver).toBe(1)
    // The old token, from the same second, no longer works; the new one does.
    expect((await as(token).me()).status).toBe(401)
    expect((await as(response.body.token).me()).status).toBe(200)
    const login = (password: string) => request(app).post('/api/auth/login').send({ email, password })
    expect((await login(PASSWORD)).status).toBe(401)
    expect((await login('a-new-made-up-password')).status).toBe(200)
  })

  test('a wrong current password → 403, and nothing changes', async () => {
    const { as, token } = await member()
    const response = await as().password({ currentPassword: 'not-the-password', newPassword: 'a-new-made-up-password' })
    expect(response.status).toBe(403)
    expect(response.body).toEqual({ error: { code: 'forbidden', message: 'הסיסמה הנוכחית שגויה.' } })
    expect((await as(token).me()).status).toBe(200)
  })

  test('10 wrong guesses at the same moment: at most 5 are checked, the rest get 429', async () => {
    const { as } = await member()
    const results = await Promise.all(
      Array.from({ length: 10 }, (_, i) => as().password({ currentPassword: `wrong-${i}-password`, newPassword: 'a-new-made-up-password' })),
    )
    const statuses = results.map((r) => r.status)
    expect(statuses.filter((s) => s === 403)).toHaveLength(5)
    expect(statuses.filter((s) => s === 429)).toHaveLength(5)
  })

  test('the right password resets the count: 4 wrong, the right one, then a wrong one is 403 again', async () => {
    const { as } = await member()
    for (let i = 0; i < 4; i++) await as().password({ currentPassword: `wrong-${i}-password`, newPassword: 'a-new-made-up-password' })
    const right = await as().password({ currentPassword: PASSWORD, newPassword: 'a-new-made-up-password' })
    expect(right.status).toBe(200)
    const again = await as(right.body.token).password({ currentPassword: 'wrong-again-password', newPassword: 'another-made-up-password' })
    expect(again.status).toBe(403)
  })

  test('the new password follows the sign-up rules', async () => {
    const { as } = await member()
    const short = await as().password({ currentPassword: PASSWORD, newPassword: '1234567' })
    expect(short.body.error.message).toBe('הסיסמה צריכה להיות באורך 8 תווים לפחות.')
  })

  test('after 5 wrong current passwords → 429, even with the right one', async () => {
    const { as } = await member()
    for (let i = 0; i < 5; i++) {
      expect((await as().password({ currentPassword: `wrong-${i}-password`, newPassword: 'a-new-made-up-password' })).status).toBe(403)
    }
    const blocked = await as().password({ currentPassword: PASSWORD, newPassword: 'a-new-made-up-password' })
    expect(blocked.status).toBe(429)
    expect(blocked.body).toEqual({ error: { code: 'rate_limited', message: 'יותר מדי ניסיונות. נסו שוב בעוד כמה דקות.' } })
  })

  test('an account without a password (Google only) → 400', async () => {
    const user = await prisma.user.create({ data: { name: 'Google בלבד', googleSub: `test-sub-${crypto.randomUUID()}` } })
    created.users.add(user.id)
    const response = await request(app).put('/api/me/password').set('authorization', `Bearer ${await tokenFor(user.id)}`)
      .send({ currentPassword: 'anything-at-all', newPassword: 'a-new-made-up-password' })
    expect(response.status).toBe(400)
    expect(response.body.error.message).toBe('לחשבון הזה אין סיסמה.')
  })
})
