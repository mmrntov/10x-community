import { useState } from 'react'
import { follow, getMe, unfollow } from '../api/client'
import { useMe } from '../api/meContext'
import type { FollowState } from '../api/types'
import { errorMessage } from '../errorMessage'

/** "מעקב" or "מעקב פעיל" (a click on it stops following). The server's answer gives the new count. */
type Props = {
  user: { id: string; name: string; followedByMe: boolean }
  onChange: (state: FollowState) => void
  /** In a list of people, the button also says whose it is, for screen readers. */
  named?: boolean
  className?: string
}

export function FollowButton({ user, onChange, named = false, className = 'mt-2' }: Props) {
  const { update } = useMe()
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function toggle() {
    if (sending) return
    setSending(true)
    setError(null)
    try {
      const state = await (user.followedByMe ? unfollow(user.id) : follow(user.id))
      onChange(state)
      // The personal Feed's empty message depends on how many people I follow: ask the server, which knows best.
      getMe().then(update, () => {})
    } catch (failure) {
      setError(errorMessage(failure))
    } finally {
      setSending(false)
    }
  }

  return (
    <div className={className}>
      <button type="button" onClick={toggle} disabled={sending}
        aria-label={named ? `${user.followedByMe ? 'מעקב פעיל' : 'מעקב'}: ${user.name}` : undefined}
        className={`min-h-11 rounded-lg px-5 font-medium disabled:opacity-60 ${user.followedByMe ? 'border border-brand text-brand' : 'bg-brand text-white hover:bg-brand-dark'}`}>
        {user.followedByMe ? 'מעקב פעיל' : 'מעקב'}
      </button>
      {error && <p role="alert" className="mt-1 text-sm font-medium text-danger">{error}</p>}
    </div>
  )
}
