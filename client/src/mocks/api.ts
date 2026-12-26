// The only way screens read and change data in stage 1. In stage 2 this file is replaced by calls to the server.
// Changes live in memory only: refreshing the page brings back the mock data (specs/stage-1.md, bonus).
import { useSyncExternalStore } from 'react'
import { comments, currentUserId, likes, posts, users } from './data'
import type { CommentView, Like, PostView, User } from './types'

type StoredPost = { id: string; authorId: string; content: string; createdAt: Date }

/** Times in the mock data are relative to the moment the page loaded. */
const loadedAt = Date.now()
const toDate = (minutesAgo: number) => new Date(loadedAt - minutesAgo * 60_000)

export const MAX_POST_LENGTH = 2000

let state = initialState()
let version = 0
const listeners = new Set<() => void>()

function initialState() {
  return {
    posts: posts.map(({ minutesAgo, ...post }): StoredPost => ({ ...post, createdAt: toDate(minutesAgo) })),
    likes: likes.map((like): Like => ({ ...like })),
    nextId: 1,
  }
}

function changed() {
  version++
  listeners.forEach((listener) => listener())
}

/** Screens call this so they show changes made in memory. */
export function useMockData() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => version,
  )
}

/** Brings back the original mock data. Used by tests. */
export function resetMockData() {
  state = initialState()
  changed()
}

function findUser(id: string): User {
  const user = users.find((item) => item.id === id)
  if (!user) throw new Error(`Mock data refers to a missing user: ${id}`)
  return user
}

const byNewest = (a: StoredPost, b: StoredPost) => b.createdAt.getTime() - a.createdAt.getTime()

function toView(post: StoredPost): PostView {
  return {
    id: post.id,
    author: findUser(post.authorId),
    content: post.content,
    createdAt: post.createdAt,
    likeCount: state.likes.filter((like) => like.postId === post.id).length,
    commentCount: comments.filter((comment) => comment.postId === post.id).length,
    likedByMe: state.likes.some((like) => like.postId === post.id && like.userId === currentUserId),
  }
}

export function getCurrentUser(): User {
  return findUser(currentUserId)
}

export function getUser(id: string): User | null {
  return users.find((user) => user.id === id) ?? null
}

/** All posts, newest first. */
export function getFeed(): PostView[] {
  return state.posts.toSorted(byNewest).map(toView)
}

export function getPost(id: string): PostView | null {
  const post = state.posts.find((item) => item.id === id)
  return post ? toView(post) : null
}

/** A user's posts, newest first. */
export function getUserPosts(userId: string): PostView[] {
  return state.posts.filter((post) => post.authorId === userId).toSorted(byNewest).map(toView)
}

/** Comments on a post, oldest first. */
export function getComments(postId: string): CommentView[] {
  return comments
    .filter((comment) => comment.postId === postId)
    .toSorted((a, b) => b.minutesAgo - a.minutesAgo)
    .map((comment) => ({
      id: comment.id,
      author: findUser(comment.authorId),
      content: comment.content,
      createdAt: toDate(comment.minutesAgo),
    }))
}

/** Bonus: a new post by the current user. Returns an error message instead when the text is not valid. */
export function createPost(content: string): { error: string } | { post: PostView } {
  if (content.trim() === '') return { error: 'צריך לכתוב משהו.' }
  if (content.length > MAX_POST_LENGTH) return { error: `אפשר לכתוב עד ${MAX_POST_LENGTH.toLocaleString('he')} תווים.` }
  const post: StoredPost = { id: `new${state.nextId++}`, authorId: currentUserId, content, createdAt: new Date() }
  // Newest first in the list too, so posts created in the same millisecond keep their order.
  state.posts = [post, ...state.posts]
  changed()
  return { post: toView(post) }
}

/** Bonus: like a post, or take the like back. */
export function toggleLike(postId: string) {
  if (!state.posts.some((post) => post.id === postId)) return
  const mine = (like: Like) => like.postId === postId && like.userId === currentUserId
  state.likes = state.likes.some(mine)
    ? state.likes.filter((like) => !mine(like))
    : [...state.likes, { postId, userId: currentUserId }]
  changed()
}
