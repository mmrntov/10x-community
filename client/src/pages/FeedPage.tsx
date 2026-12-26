import { getFeed } from '../api/client'
import type { Page, Post } from '../api/types'
import { useLoad } from '../api/useLoad'
import { Composer } from '../components/Composer'
import { LoadStatus } from '../components/LoadStatus'
import { PostList } from '../components/PostList'
import { useTitle } from '../useTitle'

export function FeedPage() {
  const { state, update, retry } = useLoad('feed', () => getFeed())
  if (state.status !== 'ready') return <LoadStatus state={state} retry={retry} />
  return <Feed page={state.data} setPage={update} />
}

function Feed({ page, setPage }: { page: Page<Post>; setPage: (change: (page: Page<Post>) => Page<Post>) => void }) {
  useTitle('Feed')
  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold">Feed</h1>
      <Composer onCreated={(post) => setPage((current) => ({ ...current, items: [post, ...current.items] }))} />
      <PostList page={page} setPage={setPage} loadMore={getFeed} />
    </>
  )
}
