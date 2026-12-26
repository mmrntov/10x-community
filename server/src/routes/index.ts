import { commentsRouter } from './comments.ts'
import { likesRouter } from './likes.ts'
import { postsRouter } from './posts.ts'
import { usersRouter } from './users.ts'

/** Every API router, in one list for the server and the tests. */
export const apiRouters = [usersRouter, postsRouter, commentsRouter, likesRouter]
