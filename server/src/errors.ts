import type { ErrorRequestHandler, RequestHandler } from 'express'

export type ErrorCode =
  | 'validation'
  | 'bad_request'
  | 'unauthorized'
  | 'invalid_credentials'
  | 'forbidden'
  | 'invite_required'
  | 'not_found'
  | 'conflict'
  | 'rate_limited'
  | 'server_error'

const statusOf: Record<ErrorCode, number> = {
  validation: 400,
  bad_request: 400,
  unauthorized: 401,
  invalid_credentials: 401,
  forbidden: 403,
  invite_required: 403,
  not_found: 404,
  conflict: 409,
  rate_limited: 429,
  server_error: 500,
}

const defaultMessage: Record<ErrorCode, string> = {
  validation: 'הבקשה לא תקינה.',
  bad_request: 'הבקשה לא תקינה.',
  unauthorized: 'צריך להתחבר.',
  invalid_credentials: 'הדואר או הסיסמה שגויים.',
  forbidden: 'אין לך הרשאה לעשות את זה.',
  invite_required: 'כדי להצטרף צריך קוד הזמנה. הכניסו אותו במסך ההרשמה.',
  not_found: 'לא נמצא.',
  conflict: 'הכתובת כבר רשומה. אפשר להתחבר.',
  rate_limited: 'יותר מדי ניסיונות. נסו שוב בעוד כמה דקות.',
  server_error: 'משהו השתבש. נסה שוב.',
}

/** An error the user may see: status code, code and a Hebrew message (specs/stage-2.md). */
export class HttpError extends Error {
  readonly status: number
  constructor(readonly code: ErrorCode, message = defaultMessage[code]) {
    super(message)
    this.status = statusOf[code]
  }
}

export const notFound = () => new HttpError('not_found')
export const forbidden = () => new HttpError('forbidden')
export const unauthorized = () => new HttpError('unauthorized')

/** Unknown addresses under /api. */
export const unknownRoute: RequestHandler = () => {
  throw notFound()
}

/** Every error leaves the server in the same shape. Internal details go to the server log only. */
export const errorHandler: ErrorRequestHandler = (error, _request, response, next) => {
  if (response.headersSent) return next(error)
  let known: HttpError
  if (error instanceof HttpError) {
    known = error
  } else if (typeof error?.type === 'string' && error.status >= 400 && error.status < 500) {
    // Problems reading the body (not JSON, too large, unknown charset) are the request's fault.
    known = new HttpError('bad_request')
  } else {
    console.error(error)
    known = new HttpError('server_error')
  }
  response.status(known.status).json({ error: { code: known.code, message: known.message } })
}
