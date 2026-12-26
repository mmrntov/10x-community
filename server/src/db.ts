import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from './generated/prisma/client.ts'

const connectionString = process.env.DATABASE_URL
if (!connectionString) {
  // Only the variable's name is printed, never its value.
  throw new Error('DATABASE_URL is not set. Copy .env.example to .env and fill it in.')
}

export const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) })
