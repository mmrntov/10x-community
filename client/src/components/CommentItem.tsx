import { Link } from 'react-router'
import type { CommentView } from '../mocks/types'
import { Avatar } from './Avatar'
import { TimeAgo } from './TimeAgo'

export function CommentItem({ comment }: { comment: CommentView }) {
  const profileUrl = `/users/${comment.author.id}`
  return (
    <li className="flex gap-3 py-3">
      <Link to={profileUrl} tabIndex={-1} aria-hidden className="shrink-0"><Avatar user={comment.author} size="size-11 text-base" /></Link>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <Link to={profileUrl} className="flex min-h-11 items-center font-medium wrap-anywhere hover:underline">
            <bdi>{comment.author.name}</bdi>
          </Link>
          <TimeAgo date={comment.createdAt} />
        </div>
        <p dir="auto" className="whitespace-pre-wrap leading-relaxed wrap-anywhere">{comment.content}</p>
      </div>
    </li>
  )
}
