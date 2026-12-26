import { HttpError } from './errors.ts'

export const PAGE_SIZE = 20

type Position = { createdAt: Date; id: string }

/** The cursor is the time and id of the last post on the page, so the next page starts right after it. */
export function encodeCursor({ createdAt, id }: Position): string {
  return Buffer.from(JSON.stringify([createdAt.toISOString(), id])).toString('base64url')
}

export function decodeCursor(value: unknown): Position | undefined {
  if (value === undefined) return undefined
  try {
    if (typeof value !== 'string' || value === '') throw new Error('not a string')
    const parsed: unknown = JSON.parse(Buffer.from(value, 'base64url').toString('utf8'))
    if (!Array.isArray(parsed) || parsed.length !== 2) throw new Error('wrong shape')
    const [time, id] = parsed
    const createdAt = new Date(time)
    if (typeof time !== 'string' || typeof id !== 'string' || Number.isNaN(createdAt.getTime())) {
      throw new Error('wrong values')
    }
    return { createdAt, id }
  } catch {
    throw new HttpError('bad_request')
  }
}

/** Posts that come after `cursor` in "newest first, then larger id first" order. */
export function after(cursor: Position | undefined) {
  if (!cursor) return {}
  return {
    OR: [{ createdAt: { lt: cursor.createdAt } }, { createdAt: cursor.createdAt, id: { lt: cursor.id } }],
  }
}

/** Reads one row more than a page, to know whether there is a next page. */
export function toPage<T extends Position, R>(rows: T[], toItem: (row: T) => R) {
  const items = rows.slice(0, PAGE_SIZE)
  const last = items.at(-1)
  return {
    items: items.map(toItem),
    nextCursor: rows.length > PAGE_SIZE && last ? encodeCursor(last) : null,
  }
}
