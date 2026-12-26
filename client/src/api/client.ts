// The only place screens get data from: every call goes to the server under /api (specs/stage-2.md).
import type { Comment, LikeState, Page, Post, Profile, User } from './types'

export const MAX_POST_LENGTH = 2000
export const MAX_COMMENT_LENGTH = 1000
const GENERIC_MESSAGE = 'משהו השתבש. נסה שוב.'

/** A failed request. `message` is the server's Hebrew message, ready to show. Status 0: no answer at all. */
export class ApiError extends Error {
  readonly status: number
  readonly code: string
  constructor(status: number, code: string, message: string) {
    super(message)
    this.status = status
    this.code = code
  }
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let response: Response
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body === undefined ? undefined : { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, 'network', GENERIC_MESSAGE)
  }
  if (response.status === 204) return undefined as T
  const data = await response.json().catch(() => null)
  if (!response.ok || data === null) {
    // When the server is down, the dev proxy answers by itself, without our error shape.
    const error = data?.error
    throw new ApiError(response.status, error?.code ?? 'server_error', error?.message ?? GENERIC_MESSAGE)
  }
  return data as T
}

type Raw<T> = Omit<T, 'createdAt' | 'updatedAt'> & { createdAt: string; updatedAt?: string }

const toPost = (post: Raw<Post>): Post => ({
  ...post,
  createdAt: new Date(post.createdAt),
  updatedAt: new Date(post.updatedAt ?? post.createdAt),
})
const toComment = (comment: Raw<Comment>): Comment => ({ ...comment, createdAt: new Date(comment.createdAt) })
const toPostPage = (page: Page<Raw<Post>>): Page<Post> => ({ ...page, items: page.items.map(toPost) })

const id = (value: string) => encodeURIComponent(value)
const withCursor = (cursor?: string | null) => (cursor ? `?cursor=${encodeURIComponent(cursor)}` : '')

export const getMe = () => request<User>('GET', '/me')
export const getUser = (userId: string) => request<Profile>('GET', `/users/${id(userId)}`)
export const getUserPosts = async (userId: string, cursor?: string | null) =>
  toPostPage(await request('GET', `/users/${id(userId)}/posts${withCursor(cursor)}`))

export const getFeed = async (cursor?: string | null) => toPostPage(await request('GET', `/posts${withCursor(cursor)}`))
export const getPost = async (postId: string) => toPost(await request('GET', `/posts/${id(postId)}`))
export const createPost = async (content: string) => toPost(await request('POST', '/posts', { content }))
export const updatePost = async (postId: string, content: string) =>
  toPost(await request('PATCH', `/posts/${id(postId)}`, { content }))
export const deletePost = (postId: string) => request<void>('DELETE', `/posts/${id(postId)}`)

export const getComments = async (postId: string) =>
  (await request<Raw<Comment>[]>('GET', `/posts/${id(postId)}/comments`)).map(toComment)
export const createComment = async (postId: string, content: string) =>
  toComment(await request('POST', `/posts/${id(postId)}/comments`, { content }))
export const deleteComment = (commentId: string) => request<void>('DELETE', `/comments/${id(commentId)}`)

export const likePost = (postId: string) => request<LikeState>('PUT', `/posts/${id(postId)}/like`)
export const unlikePost = (postId: string) => request<LikeState>('DELETE', `/posts/${id(postId)}/like`)
