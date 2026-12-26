import { createPost, MAX_POST_LENGTH } from '../api/client'
import type { Post } from '../api/types'
import { TextForm } from './TextForm'

/** Write a new post. The server checks the text too; its message shows under the box, and the text stays. */
export function Composer({ onCreated }: { onCreated: (post: Post) => void }) {
  return (
    <TextForm label="פוסט חדש" max={MAX_POST_LENGTH} rows={3} submitLabel="פרסום" clearAfter
      onSubmit={async (text) => onCreated(await createPost(text))} className="mb-6 rounded-xl bg-card p-4" />
  )
}
