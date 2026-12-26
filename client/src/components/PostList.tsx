import { useState } from 'react'
import { replacePost } from '../api/replacePost'
import type { Page, Post } from '../api/types'
import { errorMessage } from '../errorMessage'
import { PostCard } from './PostCard'

type Props = {
  page: Page<Post>
  setPage: (change: (page: Page<Post>) => Page<Post>) => void
  loadMore: (cursor: string) => Promise<Page<Post>>
  onDeleted?: (post: Post) => void
}

/** A list of post cards, with "טעינת פוסטים נוספים" while there is a next page (specs/stage-2.md, "Pagination"). */
export function PostList({ page, setPage, loadMore, onDeleted }: Props) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState('')
  const setPosts = (change: (posts: Post[]) => Post[]) => setPage((current) => ({ ...current, items: change(current.items) }))

  async function more() {
    if (!page.nextCursor || loading) return
    setLoading(true)
    setError(null)
    try {
      const next = await loadMore(page.nextCursor)
      setPage((current) => {
        // A post made here meanwhile can also come from the server; show it once.
        const shown = new Set(current.items.map((post) => post.id))
        return { items: [...current.items, ...next.items.filter((post) => !shown.has(post.id))], nextCursor: next.nextCursor }
      })
    } catch (failure) {
      setError(errorMessage(failure))
    } finally {
      setLoading(false)
    }
  }

  // After deleting every loaded post there may still be more pages; then the button stays.
  if (page.items.length === 0 && !page.nextCursor) {
    return (
      <>
        <p role="status" className="sr-only">{notice}</p>
        <p className="py-10 text-center text-muted">עוד אין פוסטים.</p>
      </>
    )
  }
  return (
    <>
      {/* The card is gone; screen readers hear that the delete worked. */}
      <p role="status" className="sr-only">{notice}</p>
      <div className="space-y-4">
        {page.items.map((post) => (
          <PostCard key={post.id} post={post}
            onChange={(changed) => setPosts((posts) => replacePost(posts, changed))}
            onDeleted={(deleted) => {
              setPosts((posts) => posts.filter((item) => item.id !== deleted.id))
              setNotice('הפוסט נמחק.')
              onDeleted?.(deleted)
            }} />
        ))}
      </div>
      {page.nextCursor && (
        <div className="mt-6 text-center">
          <button type="button" onClick={more} disabled={loading}
            className="min-h-11 rounded-lg border border-brand px-6 font-medium text-brand hover:bg-card disabled:opacity-60">
            {loading ? 'טוען...' : 'טעינת פוסטים נוספים'}
          </button>
          {error && <p role="alert" className="mt-2 text-sm font-medium text-danger">{error}</p>}
        </div>
      )}
    </>
  )
}
