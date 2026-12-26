import type { LoadState } from '../api/useLoad'
import { useMe } from '../api/meContext'
import { NotFound } from '../pages/NotFound'
import { useTitle } from '../useTitle'

/** What a screen shows until its data is ready: loading, "not found", or an error with a retry button. */
export function LoadStatus({ state, retry }: { state: Exclude<LoadState<unknown>, { status: 'ready' }>; retry: () => void }) {
  if (state.status === 'loading') return <Loading />
  if (state.error.status === 404) return <NotFound />
  return <LoadError retry={retry} />
}

function Loading() {
  useTitle('טוען...')
  return <p role="status" className="py-10 text-center text-muted">טוען...</p>
}

function LoadError({ retry }: { retry: () => void }) {
  useTitle('שגיאה')
  const me = useMe()
  function tryAgain() {
    retry()
    // The navigation needs the current user too, so try that again if it failed.
    if (me.failed) me.retry()
  }
  return (
    <div role="alert" className="py-10 text-center">
      <p className="mb-4">לא הצלחנו לטעון. בדקו שהשרת פועל.</p>
      <button type="button" onClick={tryAgain}
        className="min-h-11 rounded-lg bg-brand px-6 font-medium text-white hover:bg-brand-dark">ניסיון נוסף</button>
    </div>
  )
}
