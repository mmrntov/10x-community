import { Link, useNavigate, useParams } from 'react-router'
import { getComments, getPost } from '../api/client'
import { useMe } from '../api/meContext'
import type { Comment, Post } from '../api/types'
import { useLoad } from '../api/useLoad'
import { CommentForm } from '../components/CommentForm'
import { CommentItem } from '../components/CommentItem'
import { LoadStatus } from '../components/LoadStatus'
import { PostCard } from '../components/PostCard'
import { useTitle } from '../useTitle'

type Data = { post: Post; comments: Comment[] }

export function PostPage() {
  const id = useParams().id ?? ''
  const { state, update, retry } = useLoad(id, async (): Promise<Data> => {
    const [post, comments] = await Promise.all([getPost(id), getComments(id)])
    return { post, comments }
  })
  if (state.status !== 'ready') return <LoadStatus state={state} retry={retry} />
  // Changes only apply to the post they came from: a late answer after moving to another post is dropped.
  const change = (postId: string, apply: (data: Data) => Data) =>
    update((data) => (data.post.id === postId ? apply(data) : data))
  return <PostScreen {...state.data} change={change} />
}

function PostScreen({ post, comments, change }: Data & { change: (postId: string, apply: (data: Data) => Data) => void }) {
  useTitle(`פוסט של ${post.author.name}`)
  const { me } = useMe()
  const navigate = useNavigate()
  // The comment list and the count on the card change together.
  const withComments = (data: Data, list: Comment[]) => ({ comments: list, post: { ...data.post, commentCount: list.length } })
  const replaceComment = (changed: Comment) =>
    change(changed.postId, (data) => withComments(data, data.comments.map((item) => (item.id === changed.id ? changed : item))))

  return (
    <>
      <Link to="/" className="mb-2 inline-flex min-h-11 items-center font-medium text-brand underline underline-offset-4">חזרה ל-Feed</Link>
      <h1 className="sr-only">פוסט של <bdi>{post.author.name}</bdi></h1>
      <PostCard post={post}
        onChange={(changed) => change(changed.id, (data) => ({ ...data, post: changed }))}
        onDeleted={() => navigate('/', { replace: true })} />
      <section aria-labelledby="comments-title" className="mt-6">
        <h2 id="comments-title" className="mb-2 text-lg font-semibold">תגובות</h2>
        {comments.length === 0 ? (
          <p className="py-6 text-center text-muted">עוד אין תגובות.</p>
        ) : (
          <ul className="divide-y divide-line rounded-xl bg-card px-4">
            {comments.map((comment) => (
              <CommentItem key={comment.id} comment={comment}
                canDelete={!!me && (me.id === comment.author.id || me.id === post.author.id)}
                canEdit={me?.id === comment.author.id}
                onChange={replaceComment}
                onDeleted={(deleted) => change(post.id, (data) => withComments(data, data.comments.filter((item) => item.id !== deleted.id)))} />
            ))}
          </ul>
        )}
        <CommentForm postId={post.id} onCreated={(comment) => change(comment.postId, (data) => withComments(data, [...data.comments, comment]))} />
      </section>
    </>
  )
}
