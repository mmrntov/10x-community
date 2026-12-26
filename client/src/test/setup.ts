import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach, vi } from 'vitest'
import { fakeFetch, server } from './fixtures'

// Screens talk to a fake server in tests (specs/stage-2.md).
beforeEach(() => {
  vi.stubGlobal('fetch', fakeFetch)
})

afterEach(() => {
  cleanup()
  server.reset()
  vi.unstubAllGlobals()
})
