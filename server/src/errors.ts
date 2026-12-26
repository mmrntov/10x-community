import type { ErrorRequestHandler, RequestHandler } from 'express'

export type ErrorCode = 'validation' | 'bad_request' | 'forbidden' | 'not_found' | 'server_error'

const statusOf: Record<ErrorCode, number> = {
  validation: 400,
  bad_request: 400,
  forbidden: 403,
  not_found: 404,
  server_error: 500,
}

const defaultMessage: Record<ErrorCode, string> = {
  validation: 'הבקשה לא תקינה.',
  bad_request: 'הבקשה לא תקינה.',
  forbidden: 'אין לך הרשאה לעשות את זה.',
  not_found: 'לא נמצא.',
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
