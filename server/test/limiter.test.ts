import { describe, expect, test } from 'vitest'
import { AttemptLimiter } from '../src/auth/limiter.ts'

describe('the attempt counter', () => {
  test('blocks after the limit, until the window from the first failure has passed', () => {
    const limiter = new AttemptLimiter(3, 1000)
    for (let i = 0; i < 3; i++) limiter.fail('a', 0)
    expect(limiter.isBlocked('a', 999)).toBe(true)
    expect(limiter.isBlocked('a', 1000)).toBe(false)
    expect(limiter.isBlocked('b', 0)).toBe(false)
  })

  test('tryAttempt counts first: 3 allowed, the 4th refused, and allowed again after reset', () => {
    const limiter = new AttemptLimiter(3, 1000)
    expect([1, 2, 3, 4].map(() => limiter.tryAttempt('a', 0))).toEqual([true, true, true, false])
    limiter.reset('a')
    expect(limiter.tryAttempt('a', 0)).toBe(true)
  })

  test('reset clears one key', () => {
    const limiter = new AttemptLimiter(1, 1000)
    limiter.fail('a', 0)
    limiter.reset('a')
    expect(limiter.isBlocked('a', 1)).toBe(false)
  })

  test('a full table blocks new keys and never pushes out old ones early', () => {
    const limiter = new AttemptLimiter(2, 1000, 2)
    limiter.fail('victim', 0)
    limiter.fail('victim', 0)
    limiter.fail('x', 0)
    expect(limiter.isBlocked('new-key', 10)).toBe(true)
    expect(limiter.isBlocked('victim', 10)).toBe(true)
    // After the window, expired entries make room again.
    expect(limiter.isBlocked('new-key', 1000)).toBe(false)
  })
})

describe('undo', () => {
  test('takes back one attempt', () => {
    const limiter = new AttemptLimiter(2, 1000)
    limiter.tryAttempt('a', 0)
    limiter.tryAttempt('a', 0)
    expect(limiter.tryAttempt('a', 0)).toBe(false)
    limiter.undo('a', 0)
    expect(limiter.tryAttempt('a', 0)).toBe(true)
  })

  test('an entry back at 0 frees its place in a full table', () => {
    const limiter = new AttemptLimiter(5, 1000, 1)
    limiter.tryAttempt('a', 0)
    expect(limiter.tryAttempt('b', 0)).toBe(false)
    limiter.undo('a', 0)
    expect(limiter.tryAttempt('b', 0)).toBe(true)
  })
})
