import { Link, useParams } from 'react-router'
import { CommentItem } from '../components/CommentItem'
import { PostCard } from '../components/PostCard'
import { getComments, getPost, useMockData } from '../mocks/api'
import type { PostView } from '../mocks/types'
import { useTitle } from '../useTitle'
import { NotFound } from './NotFound'

export function PostPage() {
  useMockData()
  const post = getPost(useParams().id ?? '')
  return post ? <PostScreen post={post} /> : <NotFound />
}

function PostScreen({ post }: { post: PostView }) {
  useTitle(`פוסט של ${post.author.name}`)
  const comments = getComments(post.id)
  return (
    <>
      <Link to="/" className="mb-2 inline-flex min-h-11 items-center font-medium text-brand underline underline-offset-4">חזרה ל-Feed</Link>
      <h1 className="sr-only">פוסט של <bdi>{post.author.name}</bdi></h1>
      <PostCard post={post} />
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
