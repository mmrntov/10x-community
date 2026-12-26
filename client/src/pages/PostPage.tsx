import { Link, useParams } from 'react-router'
import { getComments, getPost } from '../api/client'
import type { Comment, Post } from '../api/types'
import { useLoad } from '../api/useLoad'
import { CommentItem } from '../components/CommentItem'
import { LoadStatus } from '../components/LoadStatus'
import { PostCard } from '../components/PostCard'
import { useTitle } from '../useTitle'

type Data = { post: Post; comments: Comment[] }
// A late answer (e.g. a like) for another post, after moving between posts, must not replace this one.

export function PostPage() {
  const id = useParams().id ?? ''
  const { state, update, retry } = useLoad(id, async (): Promise<Data> => {
    const [post, comments] = await Promise.all([getPost(id), getComments(id)])
    return { post, comments }
  })
  if (state.status !== 'ready') return <LoadStatus state={state} retry={retry} />
  return <PostScreen {...state.data} onChange={(post) => update((data) => (data.post.id === post.id ? { ...data, post } : data))} />
}

function PostScreen({ post, comments, onChange }: Data & { onChange: (post: Post) => void }) {
  useTitle(`פוסט של ${post.author.name}`)
  return (
    <>
      <Link to="/" className="mb-2 inline-flex min-h-11 items-center font-medium text-brand underline underline-offset-4">חזרה ל-Feed</Link>
      <h1 className="sr-only">פוסט של <bdi>{post.author.name}</bdi></h1>
      <PostCard post={post} onChange={onChange} />
      <section aria-labelledby="comments-title" className="mt-6">
        <h2 id="comments-title" className="mb-2 text-lg font-semibold">תגובות</h2>
        {comments.length === 0 ? (
          <p className="py-6 text-center text-muted">עוד אין תגובות.</p>
        ) : (
          <ul className="divide-y divide-line rounded-xl bg-card px-4">
            {comments.map((comment) => <CommentItem key={comment.id} comment={comment} />)}
          </ul>
        )}
      </section>
    </>
  )
}
