import express, { type Router } from 'express'
import { newLimits } from './auth/limiter.ts'
import { requireUser } from './auth/requireUser.ts'
import { errorHandler, unknownRoute } from './errors.ts'

type Routers = { publicRouters?: Router[]; routers?: Router[] }

/**
 * The REST API. Routers are passed in, so tests can add their own.
 * Public routers come first; everything after them, unknown addresses included, needs a token (specs/stage-3.md).
 */
export function createApp({ publicRouters = [], routers = [] }: Routers = {}) {
  const app = express()
  app.disable('x-powered-by')
  app.locals.limits = newLimits()
  app.use(express.json({ limit: '100kb' }))
  for (const router of publicRouters) app.use('/api', router)
  app.use('/api', requireUser)
  for (const router of routers) app.use('/api', router)
  app.use('/api', unknownRoute)
  app.use(errorHandler)
  return app
}
