import { describe, expect, test } from 'vitest'
import { createPost, getComments, toggleLike, getCurrentUser, getFeed, getPost, getUser, getUserPosts } from './api'
import { comments, likes, posts, users } from './data'

describe('mock data (specs/stage-1.md)', () => {
  test('has the agreed amounts', () => {
    expect([users.length, posts.length, comments.length, likes.length]).toEqual([5, 12, 10, 15])
  })

  test('respects the field limits', () => {
    for (const user of users) {
      expect(user.name.length).toBeLessThanOrEqual(60)
      expect(user.bio?.length ?? 0).toBeLessThanOrEqual(300)
    }
    for (const post of posts) expect(post.content.length).toBeLessThanOrEqual(2000)
    for (const comment of comments) expect(comment.content.length).toBeLessThanOrEqual(1000)
  })

  test('every reference points to something that exists, and nobody likes a post twice', () => {
    const ids = (list: { id: string }[]) => new Set(list.map((item) => item.id))
    const [userIds, postIds] = [ids(users), ids(posts)]
    for (const post of posts) expect(userIds).toContain(post.authorId)
    for (const comment of comments) {
      expect(postIds).toContain(comment.postId)
      expect(userIds).toContain(comment.authorId)
    }
    for (const like of likes) {
      expect(postIds).toContain(like.postId)
      expect(userIds).toContain(like.userId)
    }
    expect(new Set(likes.map((like) => `${like.postId}/${like.userId}`)).size).toBe(likes.length)
    for (const list of [users, posts, comments]) expect(ids(list).size).toBe(list.length)
  })

  test('includes every edge case', () => {
    const postsBy = (id: string) => posts.filter((post) => post.authorId === id).length
    expect(users.some((user) => user.name.length === 60)).toBe(true)
    expect(users.some((user) => !user.avatarUrl && !user.bio && postsBy(user.id) > 0)).toBe(true)
    expect(users.some((user) => user.avatarUrl && postsBy(user.id) === 0)).toBe(true)
    expect(posts.some((post) => post.content.length === 2000)).toBe(true)
    expect(posts.some((post) => post.content.split(/\s/).some((word) => word.length >= 80))).toBe(true)
    expect(posts.some((post) => /^[\x20-\x7e]+$/.test(post.content))).toBe(true)
    expect(posts.some((post) => post.content.includes('\n'))).toBe(true)
    const commentCounts = posts.map((post) => comments.filter((comment) => comment.postId === post.id).length)
    expect(commentCounts).toContain(6)
    expect(getFeed().some((post) => post.commentCount === 0 && post.likeCount === 0)).toBe(true)
    expect(getFeed().some((post) => post.likedByMe)).toBe(true)
  })
})

describe('mock api', () => {
  test('feed is newest first, and counts come from the data', () => {
    const feed = getFeed()
    expect(feed).toHaveLength(12)
    expect(feed.map((post) => post.createdAt.getTime())).toEqual(feed.map((post) => post.createdAt.getTime()).toSorted((a, b) => b - a))
    expect(getPost('p1')).toMatchObject({ likeCount: 3, commentCount: 6, likedByMe: true })
  })

  test('times are relative to page load', () => {
    expect(Date.now() - getPost('p1')!.createdAt.getTime()).toBe(12 * 60_000)
  })

  test('comments are oldest first', () => {
    expect(getComments('p1').map((comment) => comment.id)).toEqual(['c1', 'c2', 'c3', 'c4', 'c5', 'c6'])
  })

  test('unknown ids return nothing', () => {
    expect(getPost('nope')).toBeNull()
    expect(getUser('nope')).toBeNull()
    expect(getUserPosts('nope')).toEqual([])
  })

  test('a user without posts gets an empty list', () => {
    expect(getUser('u4')).not.toBeNull()
    expect(getUserPosts('u4')).toEqual([])
  })

  test('rejects posts that are too long, and likes on missing posts', () => {
    expect(createPost('x'.repeat(2001))).toEqual({ error: 'אפשר לכתוב עד 2,000 תווים.' })
    toggleLike('nope')
    expect(getFeed().reduce((sum, post) => sum + post.likeCount, 0)).toBe(15)
  })

  test('the current user is the first user', () => {
    expect(getCurrentUser().id).toBe('u1')
  })
})
