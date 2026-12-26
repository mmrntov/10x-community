import { useId, useRef, useState } from 'react'
import { errorMessage } from '../errorMessage'

type Props = {
  label: string
  /** The label is for screen readers only, e.g. when editing a post in place. */
  hideLabel?: boolean
  max: number
  rows: number
  initialText?: string
  submitLabel: string
  /** Sends the text. Throws on failure; the error's message shows and the text stays. */
  onSubmit: (text: string) => Promise<void>
  onCancel?: () => void
  /** Empty the box after a successful send (a new post or comment, not an edit). */
  clearAfter?: boolean
  autoFocus?: boolean
  className?: string
}

/** A text box with a counter, an error line and buttons. Used for a new post, a new comment and an edit. */
export function TextForm(props: Props) {
  const { label, hideLabel, max, rows, initialText = '', submitLabel, onSubmit, onCancel, clearAfter, autoFocus, className } = props
  const [text, setText] = useState(initialText)
  const [error, setError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const id = useId()
  const box = useRef<HTMLTextAreaElement>(null)

  function fail(message: string) {
    setError(message)
    box.current?.focus()
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (sending) return
    // The same check as the server, so an empty text needs no request.
    if (text.trim() === '') return fail('צריך לכתוב משהו.')
    setSending(true)
    try {
      await onSubmit(text)
      if (clearAfter) setText('')
      setError(null)
    } catch (failure) {
      fail(errorMessage(failure))
    } finally {
      setSending(false)
    }
  }

  return (
    <form onSubmit={submit} className={className}>
      <label htmlFor={id} className={hideLabel ? 'sr-only' : 'mb-1.5 block font-medium'}>{label}</label>
      <textarea ref={box} id={id} value={text} maxLength={max} rows={rows} dir="auto" autoFocus={autoFocus}
        aria-describedby={`${id}-count ${id}-error`} aria-invalid={error !== null}
        onChange={(event) => { setText(event.target.value); setError(null) }}
        className="w-full rounded-lg border border-[#7c8986] px-3 py-2.5 leading-relaxed" />
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button disabled={sending} className="min-h-11 rounded-lg bg-brand px-6 font-medium text-white hover:bg-brand-dark disabled:opacity-60">{submitLabel}</button>
        {onCancel && (
          <button type="button" disabled={sending} onClick={onCancel}
            className="min-h-11 rounded-md px-3 font-medium hover:bg-paper disabled:opacity-60">ביטול</button>
        )}
        <span id={`${id}-count`} dir="ltr" className="ms-auto text-sm text-muted">{text.length} / {max}</span>
      </div>
      <p id={`${id}-error`} role="alert" className="mt-2 text-sm font-medium text-danger empty:hidden">{error}</p>
    </form>
  )
}
