import type { Post } from './types'

/** Replaces one post in a list, after a like or an edit. */
export const replacePost = (posts: Post[], post: Post) => posts.map((item) => (item.id === post.id ? post : item))
