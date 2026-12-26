import { z } from 'zod'
import { HttpError } from './errors.ts'

/** Text that can be saved as it is: no NUL (PostgreSQL rejects it) and no half emoji (it would change). */
export const storable = (text: string) => !text.includes('\u0000') && text.isWellFormed()

/** Text the user wrote: trimmed, at least one character, at most `max` (counted like the browser's maxLength). */
export function contentSchema(max: number) {
  return z.object({
    content: z
      .string({ error: 'צריך לכתוב משהו.' })
      .trim()
      .min(1, 'צריך לכתוב משהו.')
      .max(max, `אפשר לכתוב עד ${max.toLocaleString('en-US')} תווים.`)
      // Text that cannot be saved as it is: NUL (PostgreSQL rejects it) or half an emoji (it would change).
      // The screens never send these, so this is a bad request, not a message for the user.
      .refine(storable, 'הבקשה לא תקינה.'),
  })
}

/**
 * Reads the request body with a schema. Extra fields are dropped.
 * A problem in a field becomes 400 validation with its Hebrew message.
 * A body that is not an object, or text that cannot be saved (the refine above), becomes bad_request.
 */
export function parseBody<T>(schema: z.ZodType<T>, body: unknown): T {
  const result = schema.safeParse(body ?? {})
  if (result.success) return result.data
  const issue = result.error.issues[0]
  if (!issue || issue.path.length === 0 || issue.code === 'custom') throw new HttpError('bad_request')
  throw new HttpError('validation', issue.message)
}
