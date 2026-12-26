// The only way screens read data in stage 1. In stage 2 this file is replaced by calls to the server.
import { comments, currentUserId, likes, posts, users } from './data'
import type { CommentView, Post, PostView, User } from './types'

/** Times in the mock data are relative to the moment the page loaded. */
const loadedAt = Date.now()
const toDate = (minutesAgo: number) => new Date(loadedAt - minutesAgo * 60_000)

function findUser(id: string): User {
  const user = users.find((item) => item.id === id)
  if (!user) throw new Error(`Mock data refers to a missing user: ${id}`)
  return user
}

const byNewest = (a: { minutesAgo: number }, b: { minutesAgo: number }) => a.minutesAgo - b.minutesAgo

function toView(post: Post): PostView {
  return {
    id: post.id,
    author: findUser(post.authorId),
    content: post.content,
    createdAt: toDate(post.minutesAgo),
    likeCount: likes.filter((like) => like.postId === post.id).length,
    commentCount: comments.filter((comment) => comment.postId === post.id).length,
    likedByMe: likes.some((like) => like.postId === post.id && like.userId === currentUserId),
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
  return posts.toSorted(byNewest).map(toView)
}

export function getPost(id: string): PostView | null {
  const post = posts.find((item) => item.id === id)
  return post ? toView(post) : null
}

/** A user's posts, newest first. */
export function getUserPosts(userId: string): PostView[] {
  return posts.filter((post) => post.authorId === userId).toSorted(byNewest).map(toView)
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
