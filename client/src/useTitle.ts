import { useEffect } from 'react'

/** Sets the browser tab title: "{page} | רשת 10x". */
export function useTitle(page: string) {
  useEffect(() => {
    document.title = `${page} | רשת 10x`
  }, [page])
}
