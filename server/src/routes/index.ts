import { authRouter } from './auth.ts'
import { commentsRouter } from './comments.ts'
import { followRouter } from './follow.ts'
import { likesRouter } from './likes.ts'
import { meRouter } from './me.ts'
import { postsRouter } from './posts.ts'
import { usersRouter } from './users.ts'

/** Routers anyone may call: sign-up and sign-in. Logout checks the token itself. */
export const publicRouters = [authRouter]

/** Every other API router. They run after requireUser, so each needs a valid token. */
export const apiRouters = [usersRouter, meRouter, postsRouter, commentsRouter, likesRouter, followRouter]
