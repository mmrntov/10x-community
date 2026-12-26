// Creates an invite code: npm run invite:create -- --uses 15 --days 30 (specs/stage-3.md).
import { parseArgs } from 'node:util'
import { formatInviteCode, newInviteCode } from '../src/auth/inviteCodes.ts'
import { prisma } from '../src/db.ts'

const { values } = parseArgs({ options: { uses: { type: 'string', default: '15' }, days: { type: 'string', default: '30' } } })
const uses = Number(values.uses)
const days = Number(values.days)
if (!Number.isInteger(uses) || uses < 1 || uses > 1000 || !Number.isFinite(days) || days <= 0 || days > 3650) {
  console.error('Usage: npm run invite:create -- --uses 15 --days 30 (uses 1-1000, days up to 3650)')
  process.exit(1)
}

try {
  const invite = await prisma.inviteCode.create({
    data: { code: newInviteCode(), maxUses: uses, expiresAt: new Date(Date.now() + days * 24 * 60 * 60 * 1000) },
  })
  console.log(`Invite code: ${formatInviteCode(invite.code)}`)
  console.log(`Uses: ${uses}. Valid until: ${invite.expiresAt.toLocaleDateString('he-IL')}.`)
} finally {
  await prisma.$disconnect()
}
