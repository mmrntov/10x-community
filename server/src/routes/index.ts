import { postsRouter } from './posts.ts'
import { usersRouter } from './users.ts'

/** Every API router, in one list for the server and the tests. */
export const apiRouters = [usersRouter, postsRouter]
