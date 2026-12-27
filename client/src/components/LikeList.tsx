import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { getLikes } from '../api/client'
import type { Author } from '../api/types'
import { Avatar } from './Avatar'

/** The server sends at most this many people: LIKE_LIST_LIMIT in server/src/routes/likes.ts (specs/extras.md, section 4). */
const LIMIT = 200

type State = { status: 'loading' } | { status: 'error' } | { status: 'ready'; people: Author[] }

/** Who liked a post. Loaded again each time it opens, so it matches the count. */
export function LikeList({ postId, likeCount, id }: { postId: string; likeCount: number; id: string }) {
  const [state, setState] = useState<State>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let current = true
    getLikes(postId).then(
      ({ items }) => current && setState({ status: 'ready', people: items }),
      () => current && setState({ status: 'error' }),
    )
    return () => { current = false }
  }, [postId, attempt])

  return (
    <div id={id} className="border-t border-line pt-2">
      {state.status === 'loading' && <p role="status" className="py-2 text-sm text-muted">טוען...</p>}
      {state.status === 'error' && (
        <div role="alert" className="flex flex-wrap items-center gap-2 py-2 text-sm">
          <span>לא הצלחנו לטעון.</span>
          <button type="button" onClick={() => { setState({ status: 'loading' }); setAttempt((n) => n + 1) }}
            className="min-h-11 rounded-md px-3 font-medium text-brand hover:bg-paper">ניסיון נוסף</button>
        </div>
      )}
      {state.status === 'ready' && (
        <>
          <ul aria-label="מי עשה לייק" className="flex flex-col">
            {state.people.map((person) => (
              <li key={person.id}>
                <Link to={`/users/${person.id}`} className="flex min-h-11 items-center gap-2 rounded-md px-1 hover:bg-paper">
                  <Avatar user={person} size="size-8 text-sm" />
                  <bdi className="min-w-0 font-medium wrap-anywhere">{person.name}</bdi>
                </Link>
              </li>
            ))}
          </ul>
          {state.people.length >= LIMIT && likeCount > state.people.length && (
            <p className="py-1 text-sm text-muted">ועוד {likeCount - state.people.length}</p>
          )}
        </>
      )}
    </div>
  )
}
