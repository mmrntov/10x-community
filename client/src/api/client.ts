// The only place screens get data from: every call goes to the server under /api (specs/stage-2.md).
import { clearToken, getToken, sessionExpired } from './token'
import type { AuthResult, Author, Comment, FollowState, LikeState, Me, Member, Page, Post, Profile } from './types'

export const MAX_POST_LENGTH = 2000
export const MAX_COMMENT_LENGTH = 1000
const GENERIC_MESSAGE = 'משהו השתבש. נסה שוב.'
export const TIMEOUT_MESSAGE = 'השרת לא ענה. נסו שוב.'
/** How long to wait for an answer before giving up, so a screen never waits forever. Tests make it shorter. */
export const DEFAULT_TIMEOUT_MS = 20_000
export const requestTimeout = { ms: DEFAULT_TIMEOUT_MS }
const isTimeout = (failure: unknown) => (failure as { name?: string } | null)?.name === 'TimeoutError'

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
  const token = getToken()
  try {
    const headers: Record<string, string> = {}
    if (body !== undefined) headers['content-type'] = 'application/json'
    // The token goes only in this header: never in the address, never in a cookie.
    if (token) headers.authorization = `Bearer ${token}`
    response = await fetch(`/api${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(requestTimeout.ms),
    })
  } catch (failure) {
    if (isTimeout(failure)) throw new ApiError(0, 'timeout', TIMEOUT_MESSAGE)
    throw new ApiError(0, 'network', GENERIC_MESSAGE)
  }
  if (response.status === 204) return undefined as T
  // The timeout also covers reading the answer.
  const data = await response.json().catch((failure: unknown) => {
    if (isTimeout(failure)) throw new ApiError(0, 'timeout', TIMEOUT_MESSAGE)
    return null
  })
  if (!response.ok || data === null) {
    // When the server is down, the dev proxy answers by itself, without our error shape.
    const error = data?.error
    // The token expired or was cancelled: forget it and go to sign-in. Failed sign-ins use another code.
    // Only when the token sent is still the one in use: a late answer must not sign out a newer sign-in.
    if (response.status === 401 && error?.code === 'unauthorized' && !path.startsWith('/auth/') && token && getToken() === token) {
      clearToken()
      sessionExpired()
    }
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
const toComment = (comment: Raw<Comment>): Comment => ({
  ...comment,
  createdAt: new Date(comment.createdAt),
  editedAt: comment.editedAt === null ? null : new Date(comment.editedAt),
})
const toPostPage = (page: Page<Raw<Post>>): Page<Post> => ({ ...page, items: page.items.map(toPost) })

const id = (value: string) => encodeURIComponent(value)
const withCursor = (cursor?: string | null) => (cursor ? `?cursor=${encodeURIComponent(cursor)}` : '')

export const getMe = () => request<Me>('GET', '/me')
export type ProfileChanges = { name: string; avatarUrl: string; bio: string }
export const updateMe = (changes: ProfileChanges) => request<Me>('PATCH', '/me', changes)
export const changePassword = (currentPassword: string, newPassword: string) =>
  request<{ token: string }>('PUT', '/me/password', { currentPassword, newPassword })

export type Registration = { name: string; email: string; password: string; inviteCode: string }
export const register = (details: Registration) => request<AuthResult>('POST', '/auth/register', details)
export const login = (email: string, password: string) => request<AuthResult>('POST', '/auth/login', { email, password })
export const loginWithGoogle = (credential: string, inviteCode?: string) =>
  request<AuthResult>('POST', '/auth/google', inviteCode ? { credential, inviteCode } : { credential })
export const logout = () => request<void>('POST', '/auth/logout')
export const getUser = (userId: string) => request<Profile>('GET', `/users/${id(userId)}`)
export const getUserPosts = async (userId: string, cursor?: string | null) =>
  toPostPage(await request('GET', `/users/${id(userId)}/posts${withCursor(cursor)}`))

export const getFeed = async (cursor?: string | null) => toPostPage(await request('GET', `/posts${withCursor(cursor)}`))
/** Posts by the people I follow (specs/stage-3.md). */
export const getFollowingFeed = async (cursor?: string | null) =>
  toPostPage(await request('GET', `/feed/following${withCursor(cursor)}`))
export const getMembers = () => request<{ items: Member[] }>('GET', '/users')
export const follow = (userId: string) => request<FollowState>('PUT', `/users/${id(userId)}/follow`)
export const unfollow = (userId: string) => request<FollowState>('DELETE', `/users/${id(userId)}/follow`)
export const getPost = async (postId: string) => toPost(await request('GET', `/posts/${id(postId)}`))
export const createPost = async (content: string, imageUrl = '') => toPost(await request('POST', '/posts', { content, imageUrl }))
/** Sends the text and the picture link together. An empty link removes the picture. */
export const updatePost = async (postId: string, content: string, imageUrl: string) =>
  toPost(await request('PATCH', `/posts/${id(postId)}`, { content, imageUrl }))
export const deletePost = (postId: string) => request<void>('DELETE', `/posts/${id(postId)}`)

export const getComments = async (postId: string) =>
  (await request<Raw<Comment>[]>('GET', `/posts/${id(postId)}/comments`)).map(toComment)
export const createComment = async (postId: string, content: string) =>
  toComment(await request('POST', `/posts/${id(postId)}/comments`, { content }))
export const getLikes = (postId: string) => request<{ items: Author[] }>('GET', `/posts/${id(postId)}/likes`)
export const updateComment = async (commentId: string, content: string) =>
  toComment(await request('PATCH', `/comments/${id(commentId)}`, { content }))
export const deleteComment = (commentId: string) => request<void>('DELETE', `/comments/${id(commentId)}`)

export const likePost = (postId: string) => request<LikeState>('PUT', `/posts/${id(postId)}/like`)
export const unlikePost = (postId: string) => request<LikeState>('DELETE', `/posts/${id(postId)}/like`)
