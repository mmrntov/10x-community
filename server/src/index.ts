import { createApp } from './app.ts'
import { jwtSecret } from './config.ts'
import { apiRouters, publicRouters } from './routes/index.ts'

// Stop at once, with a clear message, when the signing key is missing.
jwtSecret()

const port = Number(process.env.PORT) || 3000
createApp({ publicRouters, routers: apiRouters }).listen(port, () => {
  console.log(`Server: http://localhost:${port}`)
})
