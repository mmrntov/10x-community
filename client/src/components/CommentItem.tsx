import type { CommentView } from '../mocks/types'
import { AuthorLine } from './AuthorLine'

export function CommentItem({ comment }: { comment: CommentView }) {
  return (
    <li className="py-3">
      <AuthorLine author={comment.author} date={comment.createdAt}>
        <p dir="auto" className="mt-1 whitespace-pre-wrap leading-relaxed wrap-anywhere">{comment.content}</p>
      </AuthorLine>
    </li>
  )
}
