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
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<Result<T> | null>(null)
  // Until the answer for this key and attempt arrives, the screen is loading.
  const request = `${attempt}:${key}`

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
  const update = useCallback(
    (change: (data: T) => T) =>
      setResult((result) => (result?.status === 'ready' ? { ...result, data: change(result.data) } : result)),
    [],
  )
  const retry = useCallback(() => setAttempt((value) => value + 1), [])
  return { state, update, retry }
}
