import { randomBytes } from 'node:crypto'

// Tests never use the real signing key: a new random one for every run (specs/stage-3.md).
process.env.JWT_SECRET = randomBytes(32).toString('base64')
