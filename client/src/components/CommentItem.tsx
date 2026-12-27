import { useState } from 'react'
import { deleteComment } from '../api/client'
import type { Comment } from '../api/types'
import { errorMessage } from '../errorMessage'
import { AuthorLine } from './AuthorLine'
import { LinkifiedText } from './LinkifiedText'

type Props = { comment: Comment; canDelete: boolean; onDeleted: (comment: Comment) => void }

/** One comment. Its author and the post's author see "מחיקה" (bonus, specs/stage-2.md). */
export function CommentItem({ comment, canDelete, onDeleted }: Props) {
  const [error, setError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)

  async function remove() {
    setError(null)
    setSending(true)
    try {
      await deleteComment(comment.id)
      onDeleted(comment)
    } catch (failure) {
      setError(errorMessage(failure))
      setSending(false)
    }
  }

  return (
    <li className="py-3">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <AuthorLine author={comment.author} date={comment.createdAt}>
            <p dir="auto" className="mt-1 whitespace-pre-wrap leading-relaxed wrap-anywhere"><LinkifiedText text={comment.content} /></p>
          </AuthorLine>
        </div>
        {canDelete && (
          <button type="button" onClick={remove} disabled={sending} aria-label={`מחיקה: התגובה של ${comment.author.name}`}
            className="min-h-11 shrink-0 rounded-md px-3 text-sm font-medium text-danger hover:bg-paper disabled:opacity-60">מחיקה</button>
        )}
      </div>
      {error && <p role="alert" className="mt-1 text-sm font-medium text-danger">{error}</p>}
    </li>
  )
}
