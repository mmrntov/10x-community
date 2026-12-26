import { useSearchParams } from 'react-router'
import { Composer } from '../components/Composer'
import { PostCard } from '../components/PostCard'
import { getFeed, useMockData } from '../mocks/api'
import { useTitle } from '../useTitle'

export function FeedPage() {
  useTitle('Feed')
  useMockData()
  // "?empty=1" shows the empty state without changing the mock data (specs/stage-1.md).
  const [params] = useSearchParams()
  const emptyCheck = params.get('empty') === '1'
  const posts = emptyCheck ? [] : getFeed()
  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold">Feed</h1>
      {!emptyCheck && <Composer />}
      {posts.length === 0 ? (
        <p className="py-10 text-center text-muted">עוד אין פוסטים.</p>
      ) : (
        <div className="space-y-4">
          {posts.map((post) => <PostCard key={post.id} post={post} />)}
        </div>
      )}
    </>
  )
}
