import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { getMe, logout } from './client'
import { MeContext, type SessionStatus } from './meContext'
import { clearToken, getToken, onSessionExpired, saveToken } from './token'
import type { Me } from './types'

type State = { status: SessionStatus; me: Me | null; expired?: boolean }

/**
 * Who is signed in (specs/stage-3.md, "JWT"). With a token in sessionStorage, asks GET /api/me.
 * When the server rejects the token at any point, the user goes to sign-in with "פג תוקף ההתחברות".
 */
export function MeProvider({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate()
  const [state, setState] = useState<State>(() => ({ status: getToken() ? 'checking' : 'signedOut', me: null }))
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (state.status !== 'checking') return
    let current = true
    getMe().then(
      (me) => current && setState({ status: 'signedIn', me }),
      (error: { status?: number }) =>
        current && setState((state) => ({ ...state, status: error.status === 401 ? 'signedOut' : 'error', me: null })),
    )
    return () => {
      current = false
    }
  }, [state.status, attempt])

  // RequireSignIn then sends the user to sign-in, remembering the screen they were on.
  useEffect(() => onSessionExpired(() => setState({ status: 'signedOut', me: null, expired: true })), [])

  const session = {
    ...state,
    signIn(token: string, me: Me) {
      saveToken(token)
      setState({ status: 'signedIn', me })
    },
    update(me: Me, token?: string) {
      if (token) saveToken(token)
      // A late answer after signing out must not sign back in.
      if (!getToken()) return
      setState((current) => (current.status === 'signedIn' ? { ...current, me } : current))
    },
    async signOut() {
      try {
        await logout()
      } catch {
        // Signed out here anyway: the token is deleted below, and it expires within the hour.
      }
      clearToken()
      setState({ status: 'signedOut', me: null })
      navigate('/login', { replace: true })
    },
    retry() {
      setState({ status: 'checking', me: null })
      setAttempt((value) => value + 1)
    },
  }
  return <MeContext value={session}>{children}</MeContext>
}
