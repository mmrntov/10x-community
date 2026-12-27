// Google sign-in (specs/stage-3.md). Google is never called: `google.verify` is replaced in every test.
import { randomUUID } from 'node:crypto'
import request from 'supertest'
import { afterAll, afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { google, type GoogleProfile } from '../src/auth/google.ts'
import { prisma } from '../src/db.ts'
import { app, cleanUp, created, fakeEmail, newInvite } from './helpers.ts'

const CLIENT_ID = 'test-client-id.apps.googleusercontent.com'

afterAll(cleanUp)
beforeEach(() => {
  process.env.GOOGLE_CLIENT_ID = CLIENT_ID
})
afterEach(() => {
  vi.restoreAllMocks()
  delete process.env.GOOGLE_CLIENT_ID
})

/** Google says the credential belongs to this profile. */
function googleSays(profile: Partial<GoogleProfile> = {}) {
  const full = { sub: `test-sub-${randomUUID()}`, email: fakeEmail(), name: 'חבר מ-Google', picture: 'https://example.com/me.png', ...profile }
  const spy = vi.spyOn(google, 'verify').mockResolvedValue(full)
  return { profile: full, spy }
}

async function signIn(body: Record<string, unknown>) {
  const response = await request(app).post('/api/auth/google').send({ credential: 'a-fake-id-token', ...body })
  if (response.body.user?.id) created.users.add(response.body.user.id)
  return response
}

describe('Google sign-in', () => {
  test('a new account with a valid invite code: 201, a token, and a user with the Google name and picture', async () => {
    const invite = await newInvite()
    const { profile, spy } = googleSays()
    const response = await signIn({ inviteCode: invite.code })
    expect(response.status).toBe(201)
    expect(spy).toHaveBeenCalledWith('a-fake-id-token', CLIENT_ID)
    expect(response.body.user).toEqual({
      id: expect.any(String), name: 'חבר מ-Google', avatarUrl: 'https://example.com/me.png', bio: null,
      email: profile.email, hasPassword: false, followingCount: 0,
    })
    const row = await prisma.user.findUniqueOrThrow({ where: { id: response.body.user.id } })
    expect(row).toMatchObject({ googleSub: profile.sub, googleEmail: profile.email, email: null, passwordHash: null, inviteCodeId: invite.id })
    const me = await request(app).get('/api/me').set('authorization', `Bearer ${response.body.token}`)
    expect(me.body.id).toBe(row.id)
  })

  test('the same account three times is one user; the name and picture are not taken again', async () => {
    const invite = await newInvite()
    const { profile } = googleSays()
    const first = await signIn({ inviteCode: invite.code })
    await prisma.user.update({ where: { id: first.body.user.id }, data: { name: 'שם שנערך אצלנו' } })
    googleSays({ ...profile, name: 'שם אחר ב-Google' })
    const second = await signIn({})
    const third = await signIn({ inviteCode: 'NOT-A-REAL-CODE' })
    expect([second.status, third.status]).toEqual([200, 200])
    expect(new Set([first.body.user.id, second.body.user.id, third.body.user.id]).size).toBe(1)
    expect(second.body.user.name).toBe('שם שנערך אצלנו')
    expect(await prisma.user.count({ where: { googleSub: profile.sub } })).toBe(1)
    // The code is not counted again for a user who already exists.
    expect(await prisma.user.count({ where: { inviteCodeId: invite.id } })).toBe(1)
  })

  test('two first sign-ins at the same moment: one user, and both get in', async () => {
    const invite = await newInvite()
    const { profile } = googleSays()
    const results = await Promise.all([signIn({ inviteCode: invite.code }), signIn({ inviteCode: invite.code })])
    expect(results.map((r) => r.status).sort()).toEqual([200, 201])
    expect(await prisma.user.count({ where: { googleSub: profile.sub } })).toBe(1)
  })

  test('two first sign-ins at the same moment with the last use of a code: one user, and both get in', async () => {
    const once = await newInvite({ maxUses: 1 })
    const { profile } = googleSays()
    const results = await Promise.all([signIn({ inviteCode: once.code }), signIn({ inviteCode: once.code })])
    expect(results.map((r) => r.status).sort()).toEqual([200, 201])
    expect(await prisma.user.count({ where: { googleSub: profile.sub } })).toBe(1)
  })

  test('a new account without an invite code: 403 invite_required, and no user', async () => {
    const { profile } = googleSays()
    const response = await signIn({})
    expect(response.status).toBe(403)
    expect(response.body).toEqual({
      error: { code: 'invite_required', message: 'כדי להצטרף צריך קוד הזמנה. הכניסו אותו במסך ההרשמה.' },
    })
    expect(await prisma.user.count({ where: { googleSub: profile.sub } })).toBe(0)
  })

  test('a new account with a wrong or expired code: 400', async () => {
    const expired = await newInvite({ expiresAt: new Date(Date.now() - 1000) })
    googleSays()
    for (const inviteCode of ['AAAA-BBBB-CCCC', expired.code]) {
      const response = await signIn({ inviteCode })
      expect(response.status).toBe(400)
      expect(response.body.error.message).toBe('קוד ההזמנה לא תקין, או שפג תוקפו.')
    }
  })

  test('an ID token Google does not accept: 401 with the message', async () => {
    vi.spyOn(google, 'verify').mockRejectedValue(new Error('Wrong recipient'))
    const response = await signIn({})
    expect(response.status).toBe(401)
    expect(response.body).toEqual({ error: { code: 'invalid_credentials', message: 'ההתחברות עם Google נכשלה. נסו שוב.' } })
  })

  test('a missing credential: 400', async () => {
    const spy = googleSays().spy
    const response = await request(app).post('/api/auth/google').send({})
    expect(response.status).toBe(400)
    expect(spy).not.toHaveBeenCalled()
  })

  test.each([['not set', undefined], ['empty', ''], ['only spaces', '   ']])(
    'without GOOGLE_CLIENT_ID (%s): 404, and Google is not asked',
    async (_name, value) => {
      if (value === undefined) delete process.env.GOOGLE_CLIENT_ID
      else process.env.GOOGLE_CLIENT_ID = value
      const { spy } = googleSays()
      const response = await signIn({})
      expect(response.status).toBe(404)
      expect(spy).not.toHaveBeenCalled()
    },
  )

  test('an address already registered with a password: a separate user, no linking by email', async () => {
    const invite = await newInvite()
    const email = fakeEmail()
    const registered = await request(app)
      .post('/api/auth/register')
      .send({ name: 'עם סיסמה', email, password: 'a-made-up-test-password', inviteCode: invite.code })
    created.users.add(registered.body.user.id)
    googleSays({ email })
    const response = await signIn({ inviteCode: invite.code })
    expect(response.status).toBe(201)
    expect(response.body.user.id).not.toBe(registered.body.user.id)
  })

  test.each([
    ['a long name is cut to 60', { name: `  ${'א'.repeat(70)}` }, 'א'.repeat(60), 'https://example.com/me.png'],
    ['no name: the part of the email before @', { name: '  ', email: 'dana.g@example.com' }, 'dana.g', 'https://example.com/me.png'],
    ['no name and no email', { name: undefined, email: undefined }, 'חבר חדש', 'https://example.com/me.png'],
    ['an emoji on the 60th place is not cut in half', { name: `${'א'.repeat(59)}😀ב` }, `${'א'.repeat(59)}😀`, 'https://example.com/me.png'],
    ['a NUL in the name: the email is used', { name: 'א\u0000ב', email: 'nul.case@example.com' }, 'nul.case', 'https://example.com/me.png'],
    ['a picture that is not https', { picture: 'http://example.com/me.png' }, 'חבר מ-Google', null],
    ['a picture address over 500 characters', { picture: `https://example.com/${'a'.repeat(500)}` }, 'חבר מ-Google', null],
  ])('%s', async (_name, profile, name, avatarUrl) => {
    const invite = await newInvite()
    googleSays(profile)
    const response = await signIn({ inviteCode: invite.code })
    expect(response.status).toBe(201)
    expect(response.body.user).toMatchObject({ name, avatarUrl })
  })
})
