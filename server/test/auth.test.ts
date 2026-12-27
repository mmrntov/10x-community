// Sign-up, sign-in and sign-out (specs/stage-3.md). Made-up addresses and passwords only.
import { decodeJwt } from 'jose'
import request from 'supertest'
import { afterAll, describe, expect, test } from 'vitest'
import { formatInviteCode } from '../src/auth/inviteCodes.ts'
import { prisma } from '../src/db.ts'
import { app, cleanUp, created, fakeEmail, newInvite } from './helpers.ts'

afterAll(cleanUp)

const PASSWORD = 'a-made-up-test-password'

async function register(body: Record<string, unknown>) {
  const response = await request(app).post('/api/auth/register').send(body)
  if (response.body.user?.id) created.users.add(response.body.user.id)
  return response
}

async function newMember() {
  const invite = await newInvite()
  const email = fakeEmail()
  const response = await register({ name: 'חבר בדיקה', email, password: PASSWORD, inviteCode: invite.code })
  expect(response.status).toBe(201)
  return { email, token: response.body.token as string, id: response.body.user.id as string }
}

const error = (code: string, message: string) => ({ error: { code, message } })

describe('registration', () => {
  test('201 with a token and the user; the password is stored only as an Argon2id hash', async () => {
    const invite = await newInvite()
    const email = fakeEmail()
    const response = await register({ name: '  חברה חדשה ', email: `  ${email.toUpperCase()} `, password: PASSWORD, inviteCode: invite.code })
    expect(response.status).toBe(201)
    expect(response.body).toEqual({
      token: expect.stringMatching(/^[\w-]+\.[\w-]+\.[\w-]+$/),
      user: { id: expect.any(String), name: 'חברה חדשה', avatarUrl: null, bio: null, email, hasPassword: true, followingCount: 0 },
    })
    const row = await prisma.user.findUniqueOrThrow({ where: { id: response.body.user.id } })
    expect(row.passwordHash).toMatch(/^\$argon2id\$/)
    expect(row.passwordHash).not.toContain(PASSWORD)
    expect(row.inviteCodeId).toBe(invite.id)
    const me = await request(app).get('/api/me').set('authorization', `Bearer ${response.body.token}`)
    expect(me.body.id).toBe(response.body.user.id)
  })

  test.each([
    ['no name', { name: ' ' }, 'צריך לכתוב שם.'],
    ['a name over 60 characters', { name: 'א'.repeat(61) }, 'השם יכול להיות עד 60 תווים.'],
    ['a broken email', { email: 'not-an-email' }, 'כתובת הדואר לא תקינה.'],
    ['a 7-character password', { password: '1234567' }, 'הסיסמה צריכה להיות באורך 8 תווים לפחות.'],
    ['a 129-character password', { password: 'x'.repeat(129) }, 'הסיסמה יכולה להיות עד 128 תווים.'],
    ['no invite code', { inviteCode: '' }, 'קוד ההזמנה לא תקין, או שפג תוקפו.'],
    ['an unknown invite code', { inviteCode: 'AAAA-BBBB-CCCC' }, 'קוד ההזמנה לא תקין, או שפג תוקפו.'],
  ])('%s → 400 with the message', async (_name, change, message) => {
    const invite = await newInvite()
    const response = await register({ name: 'חבר', email: fakeEmail(), password: PASSWORD, inviteCode: invite.code, ...change })
    expect(response.status).toBe(400)
    expect(response.body).toEqual(error('validation', message))
  })

  test('8 and 128 characters are fine; there are no rules about digits or symbols', async () => {
    const invite = await newInvite()
    for (const password of ['abcdefgh', 'x'.repeat(128), '        ']) {
      expect((await register({ name: 'חבר', email: fakeEmail(), password, inviteCode: invite.code })).status).toBe(201)
    }
  })

  test('the invite code works without dashes, with spaces, in small letters', async () => {
    const invite = await newInvite()
    const typed = ` ${formatInviteCode(invite.code).toLowerCase().replaceAll('-', ' ')} `
    expect((await register({ name: 'חבר', email: fakeEmail(), password: PASSWORD, inviteCode: typed })).status).toBe(201)
  })

  test('an expired code and a used-up code are refused', async () => {
    const expired = await newInvite({ expiresAt: new Date(Date.now() - 1000) })
    const once = await newInvite({ maxUses: 1 })
    expect((await register({ name: 'חבר', email: fakeEmail(), password: PASSWORD, inviteCode: expired.code })).status).toBe(400)
    expect((await register({ name: 'חבר', email: fakeEmail(), password: PASSWORD, inviteCode: once.code })).status).toBe(201)
    const second = await register({ name: 'חבר', email: fakeEmail(), password: PASSWORD, inviteCode: once.code })
    expect(second.body).toEqual(error('validation', 'קוד ההזמנה לא תקין, או שפג תוקפו.'))
  })

  test('two sign-ups at the same moment cannot both take the last use of a code', async () => {
    const once = await newInvite({ maxUses: 1 })
    const results = await Promise.all(
      [1, 2, 3].map(() => register({ name: 'חבר', email: fakeEmail(), password: PASSWORD, inviteCode: once.code })),
    )
    expect(results.map((r) => r.status).sort()).toEqual([201, 400, 400])
  })

  test('an address that is already registered → 409, also in other letters', async () => {
    const { email } = await newMember()
    const invite = await newInvite()
    const response = await register({ name: 'חבר', email: ` ${email.toUpperCase()}`, password: PASSWORD, inviteCode: invite.code })
    expect(response.status).toBe(409)
    expect(response.body).toEqual(error('conflict', 'הכתובת כבר רשומה. אפשר להתחבר.'))
  })

  test('without a valid code, a registered address is not revealed: the code is checked first', async () => {
    const { email } = await newMember()
    const response = await register({ name: 'חבר', email, password: PASSWORD, inviteCode: 'AAAA-BBBB-CCCC' })
    expect(response.status).toBe(400)
    expect(response.body.error.message).toBe('קוד ההזמנה לא תקין, או שפג תוקפו.')
  })

  test('two sign-ups with the same address at the same moment: one 201, one 409', async () => {
    const invite = await newInvite()
    const email = fakeEmail()
    const results = await Promise.all([1, 2].map(() => register({ name: 'חבר', email, password: PASSWORD, inviteCode: invite.code })))
    expect(results.map((r) => r.status).sort()).toEqual([201, 409])
  })

  test('the author of the new user is the server: an id or a hash in the body is ignored', async () => {
    const invite = await newInvite()
    const response = await register({
      name: 'חבר', email: fakeEmail(), password: PASSWORD, inviteCode: invite.code, id: 'forged', passwordHash: 'x', tokenVersion: 99,
    })
    expect(response.body.user.id).not.toBe('forged')
    const row = await prisma.user.findUniqueOrThrow({ where: { id: response.body.user.id } })
    expect(row.tokenVersion).toBe(0)
  })
})

describe('text that cannot be saved', () => {
  test.each([
    ['a NUL in the name', { name: 'א\u0000ב' }],
    ['a NUL in the email', { email: 'a\u0000@example.com' }],
    ['a NUL in the invite code', { inviteCode: 'AB\u0000' }],
    ['half an emoji in the name', { name: 'א\ud800' }],
  ])('sign-up: %s → 400, not 500', async (_name, change) => {
    const invite = await newInvite()
    const response = await register({ name: 'חבר', email: fakeEmail(), password: PASSWORD, inviteCode: invite.code, ...change })
    expect(response.status).toBe(400)
  })

  test('sign-in: a NUL in the email → 400; a huge password → 400 without hashing it', async () => {
    expect((await request(app).post('/api/auth/login').send({ email: 'a\u0000@b.co', password: PASSWORD })).status).toBe(400)
    expect((await request(app).post('/api/auth/login').send({ email: fakeEmail(), password: 'x'.repeat(50_000) })).status).toBe(400)
  })
})

describe('signing in', () => {
  test('the right address and password → 200 with a token; the address is not case-sensitive', async () => {
    const { email, id } = await newMember()
    const response = await request(app).post('/api/auth/login').send({ email: ` ${email.toUpperCase()} `, password: PASSWORD })
    expect(response.status).toBe(200)
    expect(response.body.user.id).toBe(id)
    const me = await request(app).get('/api/me').set('authorization', `Bearer ${response.body.token}`)
    expect(me.status).toBe(200)
  })

  test('a wrong password and an unknown address give the same 401 and message', async () => {
    const { email } = await newMember()
    const wrong = await request(app).post('/api/auth/login').send({ email, password: 'not-the-password' })
    const unknown = await request(app).post('/api/auth/login').send({ email: fakeEmail(), password: PASSWORD })
    for (const response of [wrong, unknown]) {
      expect(response.status).toBe(401)
      expect(response.body).toEqual(error('invalid_credentials', 'הדואר או הסיסמה שגויים.'))
    }
  })

  test('a user without a password (like a Google user) gets the same message', async () => {
    const email = fakeEmail()
    const user = await prisma.user.create({ data: { name: 'בלי סיסמה', email } })
    created.users.add(user.id)
    const response = await request(app).post('/api/auth/login').send({ email, password: PASSWORD })
    expect(response.body).toEqual(error('invalid_credentials', 'הדואר או הסיסמה שגויים.'))
  })

  test('missing fields → 400', async () => {
    expect((await request(app).post('/api/auth/login').send({})).status).toBe(400)
  })
})

describe('signing out', () => {
  test('logout revokes only that token: 204, the same token no longer works, another token of the same user still does', async () => {
    const { email, token } = await newMember()
    const other = (await request(app).post('/api/auth/login').send({ email, password: PASSWORD })).body.token
    const logout = await request(app).post('/api/auth/logout').set('authorization', `Bearer ${token}`)
    expect(logout.status).toBe(204)
    created.revoked.add(decodeJwt(token).jti!)
    expect(await prisma.revokedToken.count({ where: { jti: decodeJwt(token).jti } })).toBe(1)
    expect((await request(app).get('/api/me').set('authorization', `Bearer ${token}`)).status).toBe(401)
    expect((await request(app).get('/api/me').set('authorization', `Bearer ${other}`)).status).toBe(200)
  })

  test('without a token → 401', async () => {
    expect((await request(app).post('/api/auth/logout')).status).toBe(401)
  })
})

describe('no secrets in answers', () => {
  test('no answer has a password or a hash', async () => {
    const { email, token } = await newMember()
    const answers = [
      await request(app).post('/api/auth/login').send({ email, password: PASSWORD }),
      await request(app).get('/api/me').set('authorization', `Bearer ${token}`),
      await request(app).get('/api/users/seed-u1').set('authorization', `Bearer ${token}`),
      await request(app).get('/api/posts').set('authorization', `Bearer ${token}`),
    ]
    for (const answer of answers) {
      expect(answer.text).not.toMatch(/"(password|newPassword|currentPassword|passwordHash|googleSub)"|\$argon2/)
      expect(answer.text).not.toContain(PASSWORD)
    }
  })
})
