import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach, vi } from 'vitest'
import { DEFAULT_TIMEOUT_MS, requestTimeout } from '../api/client'
import { TOKEN_KEY } from '../api/token'
import { fakeFetch, server, START_TOKEN } from './fixtures'

// Screens talk to a fake server in tests (specs/stage-2.md), and start signed in as דנה לוי (specs/stage-3.md).
beforeEach(() => {
  vi.stubGlobal('fetch', fakeFetch)
  sessionStorage.setItem(TOKEN_KEY, START_TOKEN)
})

afterEach(() => {
  cleanup()
  server.reset()
  sessionStorage.clear()
  // Tests that shorten the timeout get it back here, even when they fail.
  requestTimeout.ms = DEFAULT_TIMEOUT_MS
  vi.unstubAllGlobals()
})
