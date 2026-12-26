import { Link } from 'react-router'
import type { Author } from '../api/types'
import { Avatar } from './Avatar'
import { TimeAgo } from './TimeAgo'

/** Photo, name (both link to the profile) and time. Used by posts and comments. */
export function AuthorLine({ author, date, children }: { author: Author; date: Date; children?: React.ReactNode }) {
  const profileUrl = `/users/${author.id}`
  return (
    <div className="flex items-start gap-3">
      <Link to={profileUrl} tabIndex={-1} aria-hidden className="shrink-0"><Avatar user={author} size="size-11 text-base" /></Link>
      <div className="min-w-0 flex-1">
        <Link to={profileUrl} className="flex min-h-11 items-center font-medium wrap-anywhere hover:underline">
          <bdi>{author.name}</bdi>
        </Link>
        <TimeAgo date={date} />
        {children}
      </div>
    </div>
  )
}
