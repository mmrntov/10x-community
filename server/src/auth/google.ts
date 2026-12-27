import { OAuth2Client } from 'google-auth-library'
import { storable } from '../validation.ts'

export type GoogleProfile = { sub: string; email?: string; name?: string; picture?: string }

const client = new OAuth2Client()

/**
 * Checks a Google ID token: signature, expiry, and that it was made for our Client ID (specs/stage-3.md).
 * Tests replace `google.verify`, so they never call Google.
 */
export const google = {
  async verify(credential: string, clientId: string): Promise<GoogleProfile> {
    const ticket = await client.verifyIdToken({ idToken: credential, audience: clientId })
    const payload = ticket.getPayload()
    if (!payload?.sub) throw new Error('no sub')
    return { sub: payload.sub, email: payload.email, name: payload.name, picture: payload.picture }
  },
}

/** A name that fits our limits: cut to 60, or taken from the email, or "חבר חדש". */
export function nameFromGoogle({ name, email }: GoogleProfile) {
  return fitName(name) || fitName(email?.split('@')[0]) || 'חבר חדש'
}

/** Up to 60 characters, cut between characters (never inside an emoji), and only text that can be saved. */
function fitName(text: string | undefined) {
  const cut = Array.from(text?.trim() ?? '').slice(0, 60).join('').trim()
  return cut && storable(cut) ? cut : ''
}

/** Only an https:// address of up to 500 characters; anything else is no picture. */
export function pictureFromGoogle({ picture }: GoogleProfile) {
  return picture && picture.startsWith('https://') && picture.length <= 500 ? picture : null
}
