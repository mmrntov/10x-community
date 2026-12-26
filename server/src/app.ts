import express, { type Router } from 'express'
import { errorHandler, unknownRoute } from './errors.ts'

/** The REST API. Routers are passed in, so tests can add their own. */
export function createApp(routers: Router[] = []) {
  const app = express()
  app.disable('x-powered-by')
  app.use(express.json({ limit: '100kb' }))
  for (const router of routers) app.use('/api', router)
  app.use('/api', unknownRoute)
  app.use(errorHandler)
  return app
}
