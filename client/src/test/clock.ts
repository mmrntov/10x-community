import { vi } from 'vitest'

// A fixed clock, so relative times ("לפני שעתיים") are the same in every run.
// Only Date is faked, so timers and user events still work normally.
// This runs before setup.ts, so the fake server's times are computed against this clock.
vi.useFakeTimers({ toFake: ['Date'] })
vi.setSystemTime(new Date('2026-12-20T12:00:00Z'))
