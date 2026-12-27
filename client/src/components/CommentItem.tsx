import { useRef, useState } from 'react'
import { ApiError, deleteComment, MAX_COMMENT_LENGTH, updateComment } from '../api/client'
import type { Comment } from '../api/types'
import { errorMessage } from '../errorMessage'
import { AuthorLine } from './AuthorLine'
import { LinkifiedText } from './LinkifiedText'
import { TextForm } from './TextForm'

type Props = {
  comment: Comment
  canDelete: boolean
  canEdit: boolean
  onDeleted: (comment: Comment) => void
  onChange: (comment: Comment) => void
}

const smallButton = 'min-h-11 shrink-0 rounded-md px-3 text-sm font-medium hover:bg-paper disabled:opacity-60'

/**
 * One comment. Its author and the post's author see "מחיקה" (bonus, specs/stage-2.md).
 * Only its author sees "עריכה" (specs/extras.md, section 5).
 */
export function CommentItem({ comment, canDelete, canEdit, onDeleted, onChange }: Props) {
  const [error, setError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [editing, setEditing] = useState(false)
  const editButton = useRef<HTMLButtonElement>(null)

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

  function stopEditing() {
    setEditing(false)
    // Back to the button that opened the form, so the keyboard does not lose its place.
    requestAnimationFrame(() => editButton.current?.focus())
  }

  return (
    <li className="py-3">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <AuthorLine author={comment.author} date={comment.createdAt} edited={comment.editedAt !== null}>
            {editing ? (
              <TextForm label={`עריכת התגובה של ${comment.author.name}`} hideLabel max={MAX_COMMENT_LENGTH} rows={2}
                initialText={comment.content} submitLabel="שמירה" autoFocus className="mt-1" onCancel={stopEditing}
                onSubmit={async (text) => {
                  // The same text changes nothing, so no request and no "(נערך)".
                  if (text.trim() !== comment.content) {
                    try {
                      onChange(await updateComment(comment.id, text))
                    } catch (failure) {
                      // Deleted in the meantime (by the post's author, or in another tab): it leaves the list.
                      if (failure instanceof ApiError && failure.status === 404) return onDeleted(comment)
                      throw failure
                    }
                  }
                  stopEditing()
                }} />
            ) : (
              <p dir="auto" className="mt-1 whitespace-pre-wrap leading-relaxed wrap-anywhere"><LinkifiedText text={comment.content} /></p>
            )}
          </AuthorLine>
        </div>
        {!editing && (canEdit || canDelete) && (
          <div className="flex shrink-0">
            {canEdit && (
              <button ref={editButton} type="button" onClick={() => { setError(null); setEditing(true) }}
                aria-label={`עריכה: התגובה של ${comment.author.name}`} className={smallButton}>עריכה</button>
            )}
            {canDelete && (
              <button type="button" onClick={remove} disabled={sending} aria-label={`מחיקה: התגובה של ${comment.author.name}`}
                className={`${smallButton} text-danger`}>מחיקה</button>
            )}
          </div>
        )}
      </div>
      {error && <p role="alert" className="mt-1 text-sm font-medium text-danger">{error}</p>}
    </li>
  )
}
