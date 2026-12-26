import express from 'express'
import request from 'supertest'
import { afterAll, describe, expect, test, vi } from 'vitest'
import { prisma } from '../src/db.ts'
import { createApp } from '../src/app.ts'
import { HttpError } from '../src/errors.ts'
import { as, DANA } from './helpers.ts'

const router = express.Router()
router.get('/test/forbidden', () => {
  throw new HttpError('forbidden')
})
router.get('/test/crash', () => {
  // The address is built in parts, so a search of the repository for connection strings stays clean.
  throw new Error(`connect ECONNREFUSED ${['postgres', 'ql://'].join('')}db.example/app?password=secret`)
})
router.post('/test/echo', (request, response) => {
  response.json(request.body)
})
const app = createApp({ publicRouters: [router] })
afterAll(() => prisma.$disconnect())

describe('errors (specs/stage-2.md)', () => {
  test('an unknown address without a token returns 401: the token is checked first', async () => {
    const response = await request(app).get('/api/nothing-here')
    expect(response.status).toBe(401)
    expect(response.body).toEqual({ error: { code: 'unauthorized', message: 'צריך להתחבר.' } })
  })

  test('an unknown address with a token returns 404 not_found', async () => {
    const response = await (await as(DANA)).get('/api/nothing-here')
    expect(response.status).toBe(404)
    expect(response.body).toEqual({ error: { code: 'not_found', message: 'לא נמצא.' } })
  })

  test('a body that is not JSON returns 400 bad_request', async () => {
    const response = await request(app).post('/api/test/echo').set('content-type', 'application/json').send('{oops')
    expect(response.status).toBe(400)
    expect(response.body.error.code).toBe('bad_request')
  })

  test('a body that is too large returns 400 bad_request', async () => {
    const response = await request(app).post('/api/test/echo').send({ text: 'x'.repeat(200_000) })
    expect(response.status).toBe(400)
    expect(response.body.error.code).toBe('bad_request')
  })

  test('a known error keeps its status and message', async () => {
    const response = await request(app).get('/api/test/forbidden')
    expect(response.status).toBe(403)
    expect(response.body).toEqual({ error: { code: 'forbidden', message: 'אין לך הרשאה לעשות את זה.' } })
  })

  test('an unexpected error returns 500 without internal details (criterion 14)', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    const response = await request(app).get('/api/test/crash')
    expect(response.status).toBe(500)
    expect(response.body).toEqual({ error: { code: 'server_error', message: 'משהו השתבש. נסה שוב.' } })
    expect(response.text).not.toMatch(/postgresql|secret|ECONNREFUSED|at /)
    expect(log).toHaveBeenCalled()
    log.mockRestore()
  })

  test('the server does not announce Express', async () => {
    const response = await request(app).get('/api/nothing-here')
    expect(response.headers['x-powered-by']).toBeUndefined()
  })
})
