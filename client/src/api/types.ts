// The shapes the server returns (specs/stage-2.md, "API contract"). Times arrive as text and become dates in client.ts.
export type Author = { id: string; name: string; avatarUrl: string | null }
export type User = Author & { bio: string | null }
/** One row on the members page (specs/extras.md, section 1). */
export type Member = User & { followedByMe: boolean }
export type Profile = User & { postCount: number; followerCount: number; followingCount: number; followedByMe: boolean }
export type FollowState = Pick<Profile, 'followerCount' | 'followedByMe'>
/** The signed-in user, with details only they see. */
export type Me = User & { email: string | null; hasPassword: boolean; followingCount: number }
export type AuthResult = { token: string; user: Me }

export type Post = {
  id: string
  author: Author
  content: string
  /** A picture by link (specs/extras.md, section 3), or null. */
  imageUrl: string | null
  createdAt: Date
  updatedAt: Date
  likeCount: number
  commentCount: number
  likedByMe: boolean
}

export type Comment = { id: string; postId: string; author: Author; content: string; createdAt: Date; editedAt: Date | null }
export type LikeState = Pick<Post, 'likeCount' | 'likedByMe'>
export type Page<T> = { items: T[]; nextCursor: string | null }
