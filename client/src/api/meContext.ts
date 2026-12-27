import { createContext, useContext } from 'react'
import type { Me } from './types'

export type SessionStatus = 'checking' | 'signedOut' | 'error' | 'signedIn'

export type Session = {
  status: SessionStatus
  /** The signed-in user, or null while checking or when signed out. */
  me: Me | null
  /** The server stopped accepting the token: sign-in shows "פג תוקף ההתחברות". */
  expired?: boolean
  signIn: (token: string, user: Me) => void
  /** After editing the profile or changing the password: the new details, and a new token if there is one. */
  update: (user: Me, token?: string) => void
  signOut: () => Promise<void>
  retry: () => void
}

export const MeContext = createContext<Session>({
  status: 'signedOut',
  me: null,
  signIn: () => {},
  update: () => {},
  signOut: async () => {},
  retry: () => {},
})

export const useMe = () => useContext(MeContext)
