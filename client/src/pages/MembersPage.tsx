import { Link } from 'react-router'
import { getMembers } from '../api/client'
import { useMe } from '../api/meContext'
import type { Member } from '../api/types'
import { useLoad } from '../api/useLoad'
import { Avatar } from '../components/Avatar'
import { FollowButton } from '../components/FollowButton'
import { LoadStatus } from '../components/LoadStatus'
import { shortBio } from '../shortBio'
import { useTitle } from '../useTitle'

/** Every member, by name, with a follow button (specs/extras.md, section 1). */
export function MembersPage() {
  useTitle('חברי הקורס')
  const { me } = useMe()
  const { state, update, retry } = useLoad('members', getMembers)

  if (state.status !== 'ready') return <LoadStatus state={state} retry={retry} />
  const setMember = (id: string, change: Partial<Member>) =>
    update((data) => ({ items: data.items.map((item) => (item.id === id ? { ...item, ...change } : item)) }))

  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold">חברי הקורס</h1>
      <ul className="divide-y divide-line rounded-xl bg-card px-4">
        {state.data.items.map((member) => (
          <li key={member.id} className="flex items-center gap-3 py-3">
            <Link to={`/users/${member.id}`} tabIndex={-1} aria-hidden className="shrink-0">
              <Avatar user={member} size="size-11 text-base" />
            </Link>
            <div className="min-w-0 flex-1">
              <Link to={`/users/${member.id}`} className="flex min-h-11 items-center font-medium wrap-anywhere hover:underline">
                <bdi>{member.name}</bdi>
              </Link>
              {/* Plain text, without links: the full description is on the profile. */}
              {member.bio && <p dir="auto" className="text-sm text-muted wrap-anywhere">{shortBio(member.bio)}</p>}
            </div>
            {me && member.id !== me.id && (
              <FollowButton user={member} named className="max-w-32 shrink-0"
                onChange={({ followedByMe }) => setMember(member.id, { followedByMe })} />
            )}
          </li>
        ))}
      </ul>
    </>
  )
}
