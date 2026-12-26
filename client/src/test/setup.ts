import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

// A fixed clock, so relative times ("before 2 hours") are the same in every run.
// Only Date is faked, so timers and user events still work normally.
vi.useFakeTimers({ toFake: ['Date'] })
vi.setSystemTime(new Date('2026-12-20T12:00:00Z'))

afterEach(cleanup)
