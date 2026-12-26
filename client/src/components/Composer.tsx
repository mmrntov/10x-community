import { useId, useRef, useState } from 'react'
import { createPost, MAX_POST_LENGTH } from '../mocks/api'

/** Bonus: write a new post. Saved in memory only. */
export function Composer() {
  const [text, setText] = useState('')
  const [error, setError] = useState<string | null>(null)
  const id = useId()
  const box = useRef<HTMLTextAreaElement>(null)

  function publish(event: React.FormEvent) {
    event.preventDefault()
    const result = createPost(text)
    if ('error' in result) {
      setError(result.error)
      box.current?.focus()
      return
    }
    setText('')
    setError(null)
  }

  return (
    <form onSubmit={publish} className="mb-6 rounded-xl bg-card p-4">
      <label htmlFor={id} className="mb-1.5 block font-medium">פוסט חדש</label>
      <textarea ref={box} id={id} value={text} maxLength={MAX_POST_LENGTH} rows={3} dir="auto"
        aria-describedby={`${id}-count ${id}-error`} aria-invalid={error !== null}
        onChange={(event) => { setText(event.target.value); setError(null) }}
        className="w-full rounded-lg border border-[#7c8986] px-3 py-2.5 leading-relaxed" />
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <button className="min-h-11 rounded-lg bg-brand px-6 font-medium text-white hover:bg-brand-dark">פרסום</button>
        <span id={`${id}-count`} dir="ltr" className="ms-auto text-sm text-muted">{text.length} / {MAX_POST_LENGTH}</span>
      </div>
      <p id={`${id}-error`} role="alert" className="mt-2 text-sm font-medium text-danger empty:hidden">{error}</p>
    </form>
  )
}
