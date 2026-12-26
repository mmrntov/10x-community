/** Entities as stored in the mock data (stage 1). */
export type User = { id: string; name: string; avatarUrl: string | null; bio: string | null }
export type Post = { id: string; authorId: string; content: string; minutesAgo: number }
export type Comment = { id: string; postId: string; authorId: string; content: string; minutesAgo: number }
export type Like = { postId: string; userId: string }

/** What the screens receive. Times are dates, counts are computed. */
export type PostView = {
  id: string
  author: User
  content: string
  createdAt: Date
  likeCount: number
  commentCount: number
  likedByMe: boolean
}
export type CommentView = { id: string; author: User; content: string; createdAt: Date }
