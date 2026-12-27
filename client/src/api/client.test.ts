import { describe, expect, test, vi } from 'vitest'
import { server } from '../test/fixtures'
import { getFeed, requestTimeout, TIMEOUT_MESSAGE } from './client'
import { onSessionExpired, TOKEN_KEY } from './token'

const expired401 = { status: 401, body: { error: { code: 'unauthorized', message: 'צריך להתחבר.' } } }

describe('a server that does not answer', () => {
  test('stops waiting after the timeout, with its own message', async () => {
    requestTimeout.ms = 50
    server.hold()
    await expect(getFeed()).rejects.toThrow(TIMEOUT_MESSAGE)
  })
})

describe('a 401 from the server', () => {
  test('clears the token and reports an expired sign-in', async () => {
    const listener = vi.fn()
    const stop = onSessionExpired(listener)
    server.failNext('GET', /^\/api\/posts$/, expired401)
    await expect(getFeed()).rejects.toThrow('צריך להתחבר.')
    expect(sessionStorage.getItem(TOKEN_KEY)).toBeNull()
    expect(listener).toHaveBeenCalledOnce()
    stop()
  })

  test('for a token that is no longer in use does nothing: a newer sign-in stays', async () => {
    const listener = vi.fn()
    const stop = onSessionExpired(listener)
    const release = server.hold()
    server.failNext('GET', /^\/api\/posts$/, expired401)
    const late = getFeed()
    sessionStorage.setItem(TOKEN_KEY, 'a-newer-token')
    release()
    await expect(late).rejects.toThrow()
    expect(sessionStorage.getItem(TOKEN_KEY)).toBe('a-newer-token')
    expect(listener).not.toHaveBeenCalled()
    stop()
  })

  test('from a failed sign-in is not an expired sign-in', async () => {
    const listener = vi.fn()
    const stop = onSessionExpired(listener)
    const { login } = await import('./client')
    await expect(login('dana@example.com', 'wrong')).rejects.toThrow('הדואר או הסיסמה שגויים.')
    expect(listener).not.toHaveBeenCalled()
    stop()
  })
})
