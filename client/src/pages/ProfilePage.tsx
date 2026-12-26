import { useParams } from 'react-router'
import { getUser, getUserPosts } from '../api/client'
import { replacePost } from '../api/replacePost'
import type { Post, Profile } from '../api/types'
import { useLoad } from '../api/useLoad'
import { Avatar } from '../components/Avatar'
import { LoadStatus } from '../components/LoadStatus'
import { PostCard } from '../components/PostCard'
import { countText } from '../countText'
import { useTitle } from '../useTitle'

type Data = { user: Profile; posts: Post[] }

export function ProfilePage() {
  const id = useParams().id ?? ''
  const { state, update, retry } = useLoad(id, async (): Promise<Data> => {
    const [user, page] = await Promise.all([getUser(id), getUserPosts(id)])
    return { user, posts: page.items }
  })
  if (state.status !== 'ready') return <LoadStatus state={state} retry={retry} />
  const onChange = (post: Post) => update((data) => ({ ...data, posts: replacePost(data.posts, post) }))
  return <ProfileScreen {...state.data} onChange={onChange} />
}

function ProfileScreen({ user, posts, onChange }: Data & { onChange: (post: Post) => void }) {
  useTitle(user.name)
  return (
    <>
      <section className="mb-6 flex items-center gap-4 rounded-xl bg-card p-4">
        <Avatar user={user} size="size-20 text-3xl" />
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold wrap-anywhere"><bdi>{user.name}</bdi></h1>
          {user.bio && <p data-testid="bio" dir="auto" className="mt-1 leading-relaxed wrap-anywhere">{user.bio}</p>}
          <p data-testid="post-count" className="mt-1 text-sm text-muted">
            {countText(user.postCount, 'פוסט אחד', 'פוסטים')}
          </p>
        </div>
      </section>
      <h2 className="mb-3 text-lg font-semibold">פוסטים</h2>
      {posts.length === 0 ? (
        <p className="py-6 text-center text-muted">עוד אין פוסטים.</p>
      ) : (
        <div className="space-y-4">
          {posts.map((post) => <PostCard key={post.id} post={post} onChange={onChange} />)}
        </div>
      )}
    </>
  )
}
