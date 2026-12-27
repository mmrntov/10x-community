// Counts failed attempts in memory (specs/stage-3.md, "הגבלת ניסיונות כושלים"). Resets when the server restarts.
type Entry = { count: number; first: number }

export class AttemptLimiter {
  private readonly entries = new Map<string, Entry>()

  constructor(
    private readonly maxFailures: number,
    private readonly windowMs = 15 * 60 * 1000,
    private readonly maxEntries = 10_000,
  ) {}

  private live(key: string, now: number) {
    const entry = this.entries.get(key)
    if (entry && now - entry.first >= this.windowMs) {
      this.entries.delete(key)
      return undefined
    }
    return entry
  }

  private dropExpired(now: number) {
    for (const [key, entry] of this.entries) if (now - entry.first >= this.windowMs) this.entries.delete(key)
  }

  /** Blocked: too many failures in the window. When the table is full, new keys are blocked too. */
  isBlocked(key: string, now = Date.now()) {
    const entry = this.live(key, now)
    if (entry) return entry.count >= this.maxFailures
    if (this.entries.size >= this.maxEntries) {
      this.dropExpired(now)
      // Old entries are never pushed out early, so flooding cannot erase someone else's count.
      return this.entries.size >= this.maxEntries
    }
    return false
  }

  fail(key: string, now = Date.now()) {
    const entry = this.live(key, now)
    if (entry) entry.count += 1
    else if (this.entries.size < this.maxEntries) this.entries.set(key, { count: 1, first: now })
  }

  /**
   * Counts an attempt before it is checked, and says whether it may go on.
   * Counting first means many requests at the same moment cannot all slip past the limit.
   */
  tryAttempt(key: string, now = Date.now()) {
    if (this.isBlocked(key, now)) return false
    this.fail(key, now)
    return true
  }

  /** Takes back one counted attempt, e.g. when a counted sign-in turned out right. An empty entry frees its place. */
  undo(key: string, now = Date.now()) {
    const entry = this.live(key, now)
    if (!entry) return
    entry.count -= 1
    if (entry.count <= 0) this.entries.delete(key)
  }

  reset(key: string) {
    this.entries.delete(key)
  }
}

/** One set of counters per app, so every test file starts with empty counts. */
export const newLimits = () => ({
  /**
   * Sign-in attempts per IP address, counted before the check; a right password takes its own back.
   * 30 in 15 minutes, against one password tried on many addresses. Checked first, so a blocked IP adds nothing else.
   */
  loginIp: new AttemptLimiter(30),
  /** Sign-in attempts per email address (normalized like sign-up), counted the same way: 5 in 15 minutes. */
  loginEmail: new AttemptLimiter(5),
  /** Wrong current password when changing it, per user: 5 in 15 minutes. */
  passwordChange: new AttemptLimiter(5),
})
export type Limits = ReturnType<typeof newLimits>
