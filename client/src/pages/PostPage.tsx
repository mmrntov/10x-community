import { useParams } from 'react-router'
import { getPost } from '../mocks/api'
import { useTitle } from '../useTitle'
import { NotFound } from './NotFound'

export function PostPage() {
  const post = getPost(useParams().id ?? '')
  if (!post) return <NotFound />
  return <PostTitle name={post.author.name} />
}

function PostTitle({ name }: { name: string }) {
  useTitle(`פוסט של ${name}`)
  return <h1 className="text-2xl font-semibold">פוסט של <bdi>{name}</bdi></h1>
}
