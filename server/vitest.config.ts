import { existsSync } from 'node:fs'
import { defineConfig } from 'vitest/config'

// Tests use the same DATABASE_URL as the server. The variable from the shell wins.
if (existsSync('.env')) process.loadEnvFile('.env')

export default defineConfig({
  test: { include: ['test/**/*.test.ts'], setupFiles: ['test/setup.ts'] },
})
