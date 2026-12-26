import { createComment, MAX_COMMENT_LENGTH } from '../api/client'
import type { Comment } from '../api/types'
import { TextForm } from './TextForm'

/** "תגובה חדשה" under the comments. On an error the server's message shows and the text stays. */
export function CommentForm({ postId, onCreated }: { postId: string; onCreated: (comment: Comment) => void }) {
  return (
    <TextForm label="תגובה חדשה" max={MAX_COMMENT_LENGTH} rows={2} submitLabel="שליחה" clearAfter
      onSubmit={async (text) => onCreated(await createComment(postId, text))} className="mt-4 rounded-xl bg-card p-4" />
  )
}
