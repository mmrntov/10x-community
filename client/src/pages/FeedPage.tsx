import { Link, useSearchParams } from 'react-router'
import { getFeed, getFollowingFeed } from '../api/client'
import { useMe } from '../api/meContext'
import type { Page, Post } from '../api/types'
import { useLoad } from '../api/useLoad'
import { Composer } from '../components/Composer'
import { LoadStatus } from '../components/LoadStatus'
import { PostList } from '../components/PostList'
import { useTitle } from '../useTitle'

/** Two tabs (specs/stage-3.md): "כולם", every post, and "אני עוקב", posts by people I follow. The tab is in the address. */
export function FeedPage() {
  const following = useSearchParams()[0].get('view') === 'following'
  const load = following ? getFollowingFeed : getFeed
  const { state, update, retry } = useLoad(following ? 'following' : 'all', () => load())
  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold">Feed</h1>
      <Tabs following={following} />
      {state.status === 'ready' ? (
        <Feed page={state.data} setPage={update} following={following} loadMore={load} />
      ) : (
        <LoadStatus state={state} retry={retry} />
      )}
    </>
  )
}

function Tabs({ following }: { following: boolean }) {
  const tab = 'flex min-h-11 flex-1 items-center justify-center rounded-md px-4 font-medium aria-[current=page]:bg-card aria-[current=page]:text-brand'
  return (
    <nav aria-label="איזה Feed" className="mb-4 flex gap-1 rounded-lg bg-line/60 p-1">
      <Link to="/" aria-current={following ? undefined : 'page'} className={tab}>כולם</Link>
      <Link to="/?view=following" aria-current={following ? 'page' : undefined} className={tab}>אני עוקב</Link>
    </nav>
  )
}

type FeedProps = {
  page: Page<Post>
  setPage: (change: (page: Page<Post>) => Page<Post>) => void
  following: boolean
  loadMore: (cursor: string) => Promise<Page<Post>>
}

function Feed({ page, setPage, following, loadMore }: FeedProps) {
  useTitle(following ? 'Feed: אני עוקב' : 'Feed')
  const { me } = useMe()
  if (following && page.items.length === 0 && !page.nextCursor) {
    return (
      <p className="py-10 text-center text-muted">
        {me?.followingCount ? 'עוד אין פוסטים.' : 'עוד לא עקבת אחרי אף אחד. אפשר לעקוב מהפרופיל של חבר.'}
      </p>
    )
  }
  return (
    <>
      {/* A new post is mine, and the personal Feed has only posts by others: the box is on "כולם". */}
      {!following && <Composer onCreated={(post) => setPage((current) => ({ ...current, items: [post, ...current.items] }))} />}
      <PostList page={page} setPage={setPage} loadMore={loadMore} />
    </>
  )
}
