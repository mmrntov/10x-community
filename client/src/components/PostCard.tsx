import { Link } from 'react-router'
import type { PostView } from '../mocks/types'
import { Avatar } from './Avatar'
import { TimeAgo } from './TimeAgo'

const countText = (amount: number, one: string, many: string) => (amount === 1 ? one : `${amount} ${many}`)

/** One post: author, time, content, likes and comments (specs/stage-1.md, "Feed"). */
export function PostCard({ post }: { post: PostView }) {
  const postUrl = `/posts/${post.id}`
  const profileUrl = `/users/${post.author.id}`
  return (
    <article className="rounded-xl bg-card p-4">
      <header className="flex items-start gap-3">
        <Link to={profileUrl} tabIndex={-1} aria-hidden className="shrink-0"><Avatar user={post.author} size="size-11 text-base" /></Link>
        <div className="min-w-0">
          <Link to={profileUrl} className="flex min-h-11 items-center font-medium wrap-anywhere hover:underline">
            <bdi>{post.author.name}</bdi>
          </Link>
          <TimeAgo date={post.createdAt} />
        </div>
      </header>

      <Link to={postUrl} className="mt-3 flex min-h-11 items-center">
        <p dir="auto" className="whitespace-pre-wrap leading-relaxed wrap-anywhere">{post.content}</p>
      </Link>

      <footer className="mt-3 flex items-center gap-1 border-t border-line pt-1 text-sm">
        {/* Clicking a like comes with the bonus in feature/compose-and-like. Until then the button only shows the state. */}
        <button type="button" aria-pressed={post.likedByMe} disabled aria-label={`לייק לפוסט של ${post.author.name}`}
          className="flex min-h-11 items-center gap-1.5 rounded-md px-2 font-medium aria-pressed:text-brand">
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
    </article>
  )
}
