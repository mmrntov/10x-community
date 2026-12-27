import { useCallback, useEffect, useState } from 'react'
import { ApiError } from './client'

export type LoadState<T> = { status: 'loading' } | { status: 'error'; error: ApiError } | { status: 'ready'; data: T }
type Result<T> = { request: string } & ({ status: 'error'; error: ApiError } | { status: 'ready'; data: T })

const asApiError = (error: unknown) =>
  error instanceof ApiError ? error : new ApiError(0, 'unknown', 'משהו השתבש. נסה שוב.')

/**
 * Loads data for a screen. A new `key` (e.g. another post id) loads again; `retry` does too.
 * `update` changes the loaded data in place, after an action such as a like or a new post.
 */
export function useLoad<T>(key: string, load: () => Promise<T>) {
  // Every load gets its own number, also when coming back to a key seen before (e.g. "כולם" → "אני עוקב" → "כולם").
  const [loading, setLoad] = useState({ key, number: 0 })
  const number = loading.key === key ? loading.number : loading.number + 1
  if (loading.key !== key) setLoad({ key, number })
  const [result, setResult] = useState<Result<T> | null>(null)
  // Until the answer for this load arrives, the screen is loading.
  const request = `${number}:${key}`

  useEffect(() => {
    let current = true
    load().then(
      (data) => current && setResult({ request, status: 'ready', data }),
      (error: unknown) => current && setResult({ request, status: 'error', error: asApiError(error) }),
    )
    return () => {
      current = false
    }
    // `load` is a new function on every render; `request` says when the data to load changes.
  }, [request]) // oxlint-disable-line react-hooks/exhaustive-deps

  const state: LoadState<T> = result?.request === request ? result : { status: 'loading' }
  // Bound to this request: a late change (a next page, a new post) made for another key or attempt is dropped.
  const update = useCallback(
    (change: (data: T) => T) =>
      setResult((result) => (result?.status === 'ready' && result.request === request ? { ...result, data: change(result.data) } : result)),
    [request],
  )
  const retry = useCallback(() => setLoad((current) => ({ key: current.key, number: current.number + 1 })), [])
  return { state, update, retry }
}
