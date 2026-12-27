import { Link, useParams } from 'react-router'
import { getUser, getUserPosts } from '../api/client'
import { useMe } from '../api/meContext'
import type { Page, Post, Profile } from '../api/types'
import { useLoad } from '../api/useLoad'
import { Avatar } from '../components/Avatar'
import { FollowButton } from '../components/FollowButton'
import { LinkifiedText } from '../components/LinkifiedText'
import { LoadStatus } from '../components/LoadStatus'
import { PostList } from '../components/PostList'
import { countText } from '../countText'
import { useTitle } from '../useTitle'

type Data = { user: Profile; page: Page<Post> }

export function ProfilePage() {
  const id = useParams().id ?? ''
  const { state, update, retry } = useLoad(id, async (): Promise<Data> => {
    const [user, page] = await Promise.all([getUser(id), getUserPosts(id)])
    return { user, page }
  })
  if (state.status !== 'ready') return <LoadStatus state={state} retry={retry} />
  return <ProfileScreen {...state.data} update={update} />
}

function ProfileScreen({ user, page, update }: Data & { update: (change: (data: Data) => Data) => void }) {
  useTitle(user.name)
  const { me } = useMe()
  // A late answer (a next page, a delete) after moving to another profile must not change that one.
  const change = (apply: (data: Data) => Data) => update((data) => (data.user.id === user.id ? apply(data) : data))
  const setPage = (next: (page: Page<Post>) => Page<Post>) => change((data) => ({ ...data, page: next(data.page) }))
  const onDeleted = () => change((data) => ({ ...data, user: { ...data.user, postCount: data.user.postCount - 1 } }))
  return (
    <>
      <section className="mb-6 flex items-center gap-4 rounded-xl bg-card p-4">
        <Avatar user={user} size="size-20 text-3xl" />
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold wrap-anywhere"><bdi>{user.name}</bdi></h1>
          {user.bio && <p data-testid="bio" dir="auto" className="mt-1 leading-relaxed wrap-anywhere"><LinkifiedText text={user.bio} /></p>}
          <p data-testid="post-count" className="mt-1 text-sm text-muted">
            {countText(user.postCount, 'פוסט אחד', 'פוסטים')}
          </p>
          <p data-testid="follow-counts" className="text-sm text-muted">
            {countText(user.followerCount, 'עוקב אחד', 'עוקבים')} · {user.followingCount} במעקב
          </p>
          {me && me.id !== user.id && (
            <FollowButton user={user} onChange={(state) => change((data) => ({ ...data, user: { ...data.user, ...state } }))} />
          )}
          {me?.id === user.id && (
            <Link to="/settings/profile" className="mt-1 inline-flex min-h-11 items-center font-medium text-brand underline underline-offset-4">עריכת פרופיל</Link>
          )}
        </div>
      </section>
      <h2 className="mb-3 text-lg font-semibold">פוסטים</h2>
      <PostList page={page} setPage={setPage} loadMore={(cursor) => getUserPosts(user.id, cursor)} onDeleted={onDeleted} />
    </>
  )
}
