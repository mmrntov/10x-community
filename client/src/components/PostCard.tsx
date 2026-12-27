import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Link, useMatch, useNavigate } from 'react-router'
import { deletePost, likePost, MAX_POST_LENGTH, unlikePost, updatePost } from '../api/client'
import { useMe } from '../api/meContext'
import type { Post } from '../api/types'
import { countText } from '../countText'
import { errorMessage } from '../errorMessage'
import { hasLink, linkify } from '../linkify'
import { AuthorLine } from './AuthorLine'
import { LikeList } from './LikeList'
import { LinkifiedText } from './LinkifiedText'
import { PostImage } from './PostImage'
import { TextForm } from './TextForm'

type Props = { post: Post; onChange: (post: Post) => void; onDeleted: (post: Post) => void }
type Mode = 'view' | 'edit' | 'confirm-delete'

const smallButton = 'min-h-11 rounded-md px-3 font-medium hover:bg-paper disabled:opacity-60'

/** One post: author, time, content, likes and comments. The author can also edit and delete it (specs/stage-2.md). */
export function PostCard({ post, onChange, onDeleted }: Props) {
  const postUrl = `/posts/${post.id}`
  const navigate = useNavigate()
  const onPostPage = useMatch(postUrl) !== null
  const pieces = useMemo(() => linkify(post.content), [post.content])
  const [showLikes, setShowLikes] = useState(false)
  // Goes up when the server has saved a like or its removal, so an open list loads again only then.
  const [likesVersion, setLikesVersion] = useState(0)
  const likesId = useId()
  const { me } = useMe()
  const mine = me?.id === post.author.id
  const [mode, setMode] = useState<Mode>('view')
  const [error, setError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const editButton = useRef<HTMLButtonElement>(null)
  const deleteButton = useRef<HTMLButtonElement>(null)
  const confirmButton = useRef<HTMLButtonElement>(null)
  const previous = useRef<Mode>('view')

  // Keyboard and screen reader users keep their place: back to the button that opened the form or the question.
  useEffect(() => {
    if (mode === 'view' && previous.current === 'edit') editButton.current?.focus()
    if (mode === 'view' && previous.current === 'confirm-delete') deleteButton.current?.focus()
    previous.current = mode
  }, [mode])

  // The count changes at once. If the server fails, it goes back and a message shows.
  async function toggleLike() {
    if (sending) return
    const before = post
    const liked = !post.likedByMe
    setError(null)
    setSending(true)
    const likeCount = post.likeCount + (liked ? 1 : -1)
    // With no likes left the list closes, so a later like does not open it by itself.
    if (likeCount === 0) setShowLikes(false)
    onChange({ ...post, likedByMe: liked, likeCount })
    try {
      const saved = await (liked ? likePost(post.id) : unlikePost(post.id))
      // Others may have removed theirs in the meantime, so the server's count can also be 0.
      if (saved.likeCount === 0) setShowLikes(false)
      onChange({ ...before, ...saved })
    } catch (failure) {
      onChange(before)
      setError(errorMessage(failure))
    } finally {
      setSending(false)
      setLikesVersion((version) => version + 1)
    }
  }

  async function remove() {
    setError(null)
    setSending(true)
    try {
      await deletePost(post.id)
      onDeleted(post)
    } catch (failure) {
      setError(errorMessage(failure))
      setSending(false)
      // The button was disabled while sending; give the focus back so the user can try again.
      requestAnimationFrame(() => confirmButton.current?.focus())
    }
  }

  /** Like a click on a link: a new tab with Ctrl, Cmd or the middle button. Not while text is selected for copying. */
  function openPost(event: React.MouseEvent) {
    if (onPostPage || window.getSelection()?.toString()) return
    if (event.ctrlKey || event.metaKey || event.button === 1) window.open(postUrl, '_blank', 'noopener')
    else navigate(postUrl)
  }

  return (
    <article className="rounded-xl bg-card p-4">
      <header className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <AuthorLine author={post.author} date={post.createdAt} edited={post.updatedAt > post.createdAt} />
        </div>
        {mine && mode === 'view' && (
          <div className="flex shrink-0 text-sm">
            <button ref={editButton} type="button" className={smallButton} onClick={() => { setError(null); setMode('edit') }}>עריכה</button>
            <button ref={deleteButton} type="button" className={`${smallButton} text-danger`} onClick={() => { setError(null); setMode('confirm-delete') }}>מחיקה</button>
          </div>
        )}
      </header>

      {mode === 'edit' ? (
        <TextForm label="עריכת הפוסט" hideLabel max={MAX_POST_LENGTH} rows={4} initialText={post.content} imageUrl={post.imageUrl ?? ''}
          submitLabel="שמירה" autoFocus
          className="mt-3" onCancel={() => setMode('view')}
          onSubmit={async (text, imageUrl) => {
            // Saving the same text and picture changes nothing, so no request and no "(נערך)".
            const changed = text.trim() !== post.content || imageUrl.trim() !== (post.imageUrl ?? '')
            if (changed) onChange(await updatePost(post.id, text, imageUrl))
            setMode('view')
          }} />
      ) : hasLink(pieces) ? (
        // A link cannot sit inside another link, so here a click on the text (not on the address) opens the post.
        // The keyboard reaches the post through the comment count below.
        <div className={`mt-3 flex min-h-11 items-center ${onPostPage ? '' : 'cursor-pointer'}`}
          onClick={(event) => openPost(event)} onAuxClick={(event) => { if (event.button === 1) openPost(event) }}>
          <p dir="auto" className="whitespace-pre-wrap leading-relaxed wrap-anywhere"><LinkifiedText text={post.content} pieces={pieces} /></p>
        </div>
      ) : (
        <Link to={postUrl} className="mt-3 flex min-h-11 items-center">
          <p dir="auto" className="whitespace-pre-wrap leading-relaxed wrap-anywhere">{post.content}</p>
        </Link>
      )}

      {mode !== 'edit' && post.imageUrl && <PostImage url={post.imageUrl} />}

      {mode === 'confirm-delete' && (
        <div role="group" aria-label="אישור מחיקה" className="mt-3 rounded-lg border border-danger/40 p-3">
          <p className="mb-2 font-medium">למחוק את הפוסט? גם התגובות והלייקים שלו יימחקו.</p>
          <div className="flex gap-2">
            <button ref={confirmButton} type="button" disabled={sending} onClick={remove}
              className="min-h-11 rounded-lg bg-danger px-5 font-medium text-white disabled:opacity-60">מחיקה</button>
            <button type="button" autoFocus disabled={sending} onClick={() => { setError(null); setMode('view') }} className={smallButton}>ביטול</button>
          </div>
          {error && <p role="alert" className="mt-2 text-sm font-medium text-danger">{error}</p>}
        </div>
      )}

      <footer className="mt-3 flex items-center gap-1 border-t border-line pt-1 text-sm">
        <button type="button" aria-pressed={post.likedByMe} aria-label={`לייק לפוסט של ${post.author.name}`} onClick={toggleLike}
          className="flex min-h-11 items-center gap-1.5 rounded-md px-2 font-medium hover:bg-paper aria-pressed:text-brand">
          <svg viewBox="0 0 24 24" aria-hidden className="size-5" stroke="currentColor" strokeWidth="2"
            fill={post.likedByMe ? 'currentColor' : 'none'} strokeLinejoin="round">
            <path d="M12 20.5S3.5 15.6 3.5 9.4A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8.5 2.4c0 6.2-8.5 11.1-8.5 11.1Z" />
          </svg>
          לייק
        </button>
        {post.likeCount > 0 ? (
          <button type="button" data-testid="like-count" aria-expanded={showLikes} aria-controls={showLikes ? likesId : undefined}
            aria-label={`${countText(post.likeCount, 'לייק אחד', 'לייקים')}: מי עשה לייק`}
            onClick={() => setShowLikes((open) => !open)}
            className="flex min-h-11 items-center rounded-md px-1 hover:bg-paper hover:underline">
            {countText(post.likeCount, 'לייק אחד', 'לייקים')}
          </button>
        ) : (
          <span data-testid="like-count" className="px-1">{countText(post.likeCount, 'לייק אחד', 'לייקים')}</span>
        )}
        <Link to={postUrl} data-testid="comment-count" className="ms-auto flex min-h-11 items-center px-2 hover:underline">
          {countText(post.commentCount, 'תגובה אחת', 'תגובות')}
        </Link>
      </footer>
      {/* A new key after the server answered a like, so an open list loads again and matches the count. */}
      {showLikes && post.likeCount > 0 && <LikeList key={likesVersion} id={likesId} postId={post.id} likeCount={post.likeCount} />}
      {error && mode !== 'confirm-delete' && <p role="alert" className="text-sm font-medium text-danger">{error}</p>}
    </article>
  )
}
