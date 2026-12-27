// Bonus: limiting failed sign-ins (specs/stage-3.md). Each test uses a fresh app, so it starts with empty counts.
import { randomUUID } from 'node:crypto'
import request from 'supertest'
import { afterAll, afterEach, describe, expect, test, vi } from 'vitest'
import { AttemptLimiter } from '../src/auth/limiter.ts'
import { createApp } from '../src/app.ts'
import { google } from '../src/auth/google.ts'
import { prisma } from '../src/db.ts'
import { apiRouters, publicRouters } from '../src/routes/index.ts'
import { cleanUp, created, fakeEmail, newInvite } from './helpers.ts'

afterAll(cleanUp)
afterEach(() => {
  vi.restoreAllMocks()
  delete process.env.GOOGLE_CLIENT_ID
})

const PASSWORD = 'a-made-up-test-password'
const BLOCKED = { error: { code: 'rate_limited', message: 'יותר מדי ניסיונות. נסו שוב בעוד כמה דקות.' } }

async function setUp() {
  const app = createApp({ publicRouters, routers: apiRouters })
  const invite = await newInvite()
  const email = fakeEmail()
  const response = await request(app).post('/api/auth/register').send({ name: 'חבר', email, password: PASSWORD, inviteCode: invite.code })
  created.users.add(response.body.user.id)
  const login = (address: string, password: string) => request(app).post('/api/auth/login').send({ email: address, password })
  return { app, email, login, invite }
}

// Each sign-in runs Argon2 on purpose, and some tests here make 30 or more of them. On a slow computer,
// or with the other test files running at the same time, that takes longer than the default 5 seconds.
describe('failed sign-ins', { timeout: 30_000 }, () => {
  test('after 5 wrong passwords for an address: 429, even with the right password', async () => {
    const { email, login } = await setUp()
    for (let i = 0; i < 5; i++) expect((await login(email, `wrong-${i}-password`)).status).toBe(401)
    const blocked = await login(email, PASSWORD)
    expect(blocked.status).toBe(429)
    expect(blocked.body).toEqual(BLOCKED)
  })

  test('the address is counted however it is typed', async () => {
    const { email, login } = await setUp()
    for (const typed of [email, email.toUpperCase(), ` ${email} `, email, `  ${email.toUpperCase()}`]) await login(typed, 'wrong-password-1')
    expect((await login(email, PASSWORD)).status).toBe(429)
  })

  test('a right password resets the count', async () => {
    const { email, login } = await setUp()
    for (let i = 0; i < 4; i++) await login(email, `wrong-${i}-password`)
    expect((await login(email, PASSWORD)).status).toBe(200)
    for (let i = 0; i < 4; i++) expect((await login(email, `wrong-${i}-password`)).status).toBe(401)
  })

  test('10 wrong guesses at the same moment: 5 are checked, the rest get 429', async () => {
    const { email, login } = await setUp()
    const results = await Promise.all(Array.from({ length: 10 }, (_, i) => login(email, `wrong-${i}-password`)))
    const statuses = results.map((r) => r.status)
    expect(statuses.filter((s) => s === 401)).toHaveLength(5)
    expect(statuses.filter((s) => s === 429)).toHaveLength(5)
  })

  test("another address is not blocked by someone else's failures", async () => {
    const { email, login, app, invite } = await setUp()
    for (let i = 0; i < 5; i++) await login(email, `wrong-${i}-password`)
    const other = fakeEmail()
    const registered = await request(app).post('/api/auth/register').send({ name: 'אחר', email: other, password: PASSWORD, inviteCode: invite.code })
    created.users.add(registered.body.user.id)
    expect((await login(other, PASSWORD)).status).toBe(200)
  })

  test('30 failures from one IP with different addresses: the 31st gets 429, also for a real member', async () => {
    const { email, login } = await setUp()
    for (let i = 0; i < 30; i++) expect((await login(`test-${randomUUID()}@example.com`, PASSWORD)).status).toBe(401)
    expect((await login(email, PASSWORD)).status).toBe(429)
  })

  test('while the IP is blocked, attempts are not counted for the address', async () => {
    const { email, login, app } = await setUp()
    for (let i = 0; i < 30; i++) await login(`test-${randomUUID()}@example.com`, PASSWORD)
    for (let i = 0; i < 10; i++) expect((await login(email, `wrong-${i}-password`)).status).toBe(429)
    // Another IP (a new IP counter): the address was never counted, so the right password works.
    app.locals.limits.loginIp = new AttemptLimiter(30)
    expect((await login(email, PASSWORD)).status).toBe(200)
  })

  test('an address that is not registered gets exactly the same 429', async () => {
    const { login } = await setUp()
    const nobody = fakeEmail()
    for (let i = 0; i < 5; i++) expect((await login(nobody, `wrong-${i}-password`)).status).toBe(401)
    const blocked = await login(nobody, PASSWORD)
    expect(blocked.status).toBe(429)
    expect(blocked.body).toEqual(BLOCKED)
  })

  test('a database error is not counted as a failure, for the address or the IP', async () => {
    const { email, login } = await setUp()
    const spy = vi.spyOn(prisma.user, 'findUnique').mockRejectedValue(new Error('database down'))
    vi.spyOn(console, 'error').mockImplementation(() => {})
    for (let i = 0; i < 6; i++) expect((await login(email, PASSWORD)).status).toBe(500)
    for (let i = 0; i < 31; i++) expect((await login(`test-${randomUUID()}@example.com`, PASSWORD)).status).toBe(500)
    spy.mockRestore()
    expect((await login(email, PASSWORD)).status).toBe(200)
  })

  test('successful sign-ins do not count towards the IP limit', async () => {
    const { email, login } = await setUp()
    for (let i = 0; i < 35; i++) expect((await login(email, PASSWORD)).status).toBe(200)
  })

  test('signing in with Google is not blocked', async () => {
    const { email, login, app, invite } = await setUp()
    for (let i = 0; i < 6; i++) await login(email, `wrong-${i}-password`)
    process.env.GOOGLE_CLIENT_ID = 'test-client-id.apps.googleusercontent.com'
    vi.spyOn(google, 'verify').mockResolvedValue({ sub: `test-sub-${randomUUID()}`, email, name: 'חבר' })
    const response = await request(app).post('/api/auth/google').send({ credential: 'a-fake-id-token', inviteCode: invite.code })
    expect(response.status).toBe(201)
    created.users.add(response.body.user.id)
    expect(await prisma.user.count({ where: { id: response.body.user.id } })).toBe(1)
  })
})
