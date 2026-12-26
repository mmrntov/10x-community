import { getFeed } from '../api/client'
import { replacePost } from '../api/replacePost'
import type { Post } from '../api/types'
import { useLoad } from '../api/useLoad'
import { Composer } from '../components/Composer'
import { LoadStatus } from '../components/LoadStatus'
import { PostCard } from '../components/PostCard'
import { useTitle } from '../useTitle'

export function FeedPage() {
  const { state, update, retry } = useLoad('feed', () => getFeed())
  if (state.status !== 'ready') return <LoadStatus state={state} retry={retry} />
  const posts = state.data.items
  const setPosts = (change: (posts: Post[]) => Post[]) => update((page) => ({ ...page, items: change(page.items) }))
  return <Feed posts={posts} setPosts={setPosts} />
}

function Feed({ posts, setPosts }: { posts: Post[]; setPosts: (change: (posts: Post[]) => Post[]) => void }) {
  useTitle('Feed')
  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold">Feed</h1>
      <Composer onCreated={(post) => setPosts((list) => [post, ...list])} />
      {posts.length === 0 ? (
        <p className="py-10 text-center text-muted">עוד אין פוסטים.</p>
      ) : (
        <div className="space-y-4">
          {posts.map((post) => (
            <PostCard key={post.id} post={post} onChange={(changed) => setPosts((list) => replacePost(list, changed))} />
          ))}
        </div>
      )}
    </>
  )
}
