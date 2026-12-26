import { Navigate, Outlet, useLocation } from 'react-router'
import { useMe } from '../api/meContext'
import { LoadError, Loading } from '../components/LoadStatus'

// The screen to return to is kept in router state, not in the address, so it cannot point to another site.
type FromState = { from?: { pathname: string; search?: string; hash?: string } } | null

/** Screens for members only. A guest goes to sign-in, and comes back here afterwards. */
export function RequireSignIn() {
  const { status, retry } = useMe()
  const location = useLocation()
  if (status === 'checking') return <Loading />
  if (status === 'error') return <LoadError retry={retry} />
  if (status === 'signedOut') return <Navigate to="/login" replace state={{ from: location }} />
  return <Outlet />
}

/** Sign-in and sign-up. A member who opens them goes where they came from, or to the Feed. */
export function GuestOnly() {
  const { status } = useMe()
  const state = useLocation().state as FromState
  if (status !== 'signedIn') return <Outlet />
  // Only addresses inside the site, from router state: never another site.
  const from = state?.from?.pathname?.startsWith('/') && !state.from.pathname.startsWith('//') ? state.from : null
  return <Navigate to={from ? `${from.pathname}${from.search ?? ''}${from.hash ?? ''}` : '/'} replace />
}
