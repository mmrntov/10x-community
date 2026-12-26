import { useState } from 'react'
import { Link } from 'react-router'
import { likePost, unlikePost } from '../api/client'
import type { Post } from '../api/types'
import { countText } from '../countText'
import { AuthorLine } from './AuthorLine'

type Props = { post: Post; onChange: (post: Post) => void }

/** One post: author, time, content, likes and comments (specs/stage-1.md, "Feed"). */
export function PostCard({ post, onChange }: Props) {
  const postUrl = `/posts/${post.id}`
  const [error, setError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)

  // The count changes at once. If the server fails, it goes back and a message shows (specs/stage-2.md).
  async function toggleLike() {
    if (sending) return
    const before = post
    const liked = !post.likedByMe
    setError(null)
    setSending(true)
    onChange({ ...post, likedByMe: liked, likeCount: post.likeCount + (liked ? 1 : -1) })
    try {
      const state = await (liked ? likePost(post.id) : unlikePost(post.id))
      onChange({ ...before, ...state })
    } catch (failure) {
      onChange(before)
      setError(failure instanceof Error ? failure.message : 'משהו השתבש. נסה שוב.')
    } finally {
      setSending(false)
    }
  }

  return (
    <article className="rounded-xl bg-card p-4">
      <header>
        <AuthorLine author={post.author} date={post.createdAt} />
      </header>

      <Link to={postUrl} className="mt-3 flex min-h-11 items-center">
        <p dir="auto" className="whitespace-pre-wrap leading-relaxed wrap-anywhere">{post.content}</p>
      </Link>

      <footer className="mt-3 flex items-center gap-1 border-t border-line pt-1 text-sm">
        <button type="button" aria-pressed={post.likedByMe} aria-label={`לייק לפוסט של ${post.author.name}`} onClick={toggleLike}
          className="flex min-h-11 items-center gap-1.5 rounded-md px-2 font-medium hover:bg-paper aria-pressed:text-brand">
          <svg viewBox="0 0 24 24" aria-hidden className="size-5" stroke="currentColor" strokeWidth="2"
            fill={post.likedByMe ? 'currentColor' : 'none'} strokeLinejoin="round">
            <path d="M12 20.5S3.5 15.6 3.5 9.4A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8.5 2.4c0 6.2-8.5 11.1-8.5 11.1Z" />
          </svg>
          לייק
        </button>
        <span data-testid="like-count" className="px-1">{countText(post.likeCount, 'לייק אחד', 'לייקים')}</span>
        <Link to={postUrl} data-testid="comment-count" className="ms-auto flex min-h-11 items-center px-2 hover:underline">
          {countText(post.commentCount, 'תגובה אחת', 'תגובות')}
        </Link>
      </footer>
      {error && <p role="alert" className="text-sm font-medium text-danger">{error}</p>}
    </article>
  )
}
