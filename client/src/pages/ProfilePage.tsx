import { useParams } from 'react-router'
import { Avatar } from '../components/Avatar'
import { countText } from '../countText'
import { PostCard } from '../components/PostCard'
import { getUser, getUserPosts, useMockData } from '../mocks/api'
import type { User } from '../mocks/types'
import { useTitle } from '../useTitle'
import { NotFound } from './NotFound'

export function ProfilePage() {
  useMockData()
  const user = getUser(useParams().id ?? '')
  return user ? <ProfileScreen user={user} /> : <NotFound />
}

function ProfileScreen({ user }: { user: User }) {
  useTitle(user.name)
  const posts = getUserPosts(user.id)
  return (
    <>
      <section className="mb-6 flex items-center gap-4 rounded-xl bg-card p-4">
        <Avatar user={user} size="size-20 text-3xl" />
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold wrap-anywhere"><bdi>{user.name}</bdi></h1>
          {user.bio && <p data-testid="bio" dir="auto" className="mt-1 leading-relaxed wrap-anywhere">{user.bio}</p>}
          <p data-testid="post-count" className="mt-1 text-sm text-muted">
            {countText(posts.length, 'פוסט אחד', 'פוסטים')}
          </p>
        </div>
      </section>
      <h2 className="mb-3 text-lg font-semibold">פוסטים</h2>
      {posts.length === 0 ? (
        <p className="py-6 text-center text-muted">עוד אין פוסטים.</p>
      ) : (
        <div className="space-y-4">
          {posts.map((post) => <PostCard key={post.id} post={post} />)}
        </div>
      )}
    </>
  )
}
