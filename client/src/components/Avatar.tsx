import type { Author } from '../api/types'

/** A user's photo, or the first letter of their name when there is none. */
export function Avatar({ user, size = 'size-10 text-base' }: { user: Author; size?: string }) {
  if (user.avatarUrl) {
    return <img src={user.avatarUrl} alt="" className={`${size} shrink-0 rounded-full object-cover`} />
  }
  return (
    <span aria-hidden data-testid="avatar-letter"
      className={`${size} grid shrink-0 place-items-center rounded-full bg-brand font-semibold text-white`}>
      {[...user.name.trim()][0]?.toUpperCase()}
    </span>
  )
}
