import { getMe } from './client'
import { MeContext } from './meContext'
import { useLoad } from './useLoad'

/** Asks the server once who the current user is. Until stage 3, the server decides (specs/stage-2.md). */
export function MeProvider({ children }: { children: React.ReactNode }) {
  const { state, retry } = useLoad('me', getMe)
  const me = state.status === 'ready' ? state.data : null
  return <MeContext value={{ me, failed: state.status === 'error', retry }}>{children}</MeContext>
}
