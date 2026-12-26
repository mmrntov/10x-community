import { createApp } from './app.ts'
import { apiRouters } from './routes/index.ts'

const port = Number(process.env.PORT) || 3000
createApp(apiRouters).listen(port, () => {
  console.log(`Server: http://localhost:${port}`)
})
