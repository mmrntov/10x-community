import { useId, useRef, useState } from 'react'
import { errorMessage } from '../errorMessage'

/** "קישור התמונה צריך להתחיל ב-https://." and "קישור התמונה יכול להיות עד 500 תווים." (specs/extras.md). */
const IMAGE_MESSAGE_START = 'קישור התמונה'

type Props = {
  label: string
  /** The label is for screen readers only, e.g. when editing a post in place. */
  hideLabel?: boolean
  max: number
  rows: number
  initialText?: string
  submitLabel: string
  /** Adds the "קישור לתמונה (לא חובה)" field of a post (specs/extras.md, section 3), starting with this link. */
  imageUrl?: string
  /** Sends the text, and the picture link when the form has one. Throws on failure; the message shows and the text stays. */
  onSubmit: (text: string, imageUrl: string) => Promise<void>
  onCancel?: () => void
  /** Empty the box after a successful send (a new post or comment, not an edit). */
  clearAfter?: boolean
  autoFocus?: boolean
  className?: string
}

/** A text box with a counter, an error line and buttons. Used for a new post, a new comment and an edit. */
export function TextForm(props: Props) {
  const { label, hideLabel, max, rows, initialText = '', submitLabel, onSubmit, onCancel, clearAfter, autoFocus, className } = props
  const hasImage = props.imageUrl !== undefined
  const [text, setText] = useState(initialText)
  const [image, setImage] = useState(props.imageUrl ?? '')
  const [error, setError] = useState<string | null>(null)
  // Which field the error is about: the server's messages about the picture link start the same way.
  const [errorOn, setErrorOn] = useState<'text' | 'image'>('text')
  const [sending, setSending] = useState(false)
  const id = useId()
  const box = useRef<HTMLTextAreaElement>(null)
  const imageBox = useRef<HTMLInputElement>(null)

  function fail(message: string) {
    const onImage = hasImage && message.startsWith(IMAGE_MESSAGE_START)
    setError(message)
    setErrorOn(onImage ? 'image' : 'text')
    ;(onImage ? imageBox.current : box.current)?.focus()
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (sending) return
    // The same check as the server, so an empty text needs no request.
    if (text.trim() === '') return fail('צריך לכתוב משהו.')
    setSending(true)
    try {
      await onSubmit(text, image)
      if (clearAfter) {
        setText('')
        setImage('')
      }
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
        aria-describedby={`${id}-count ${id}-error`} aria-invalid={error !== null && errorOn === 'text'}
        onChange={(event) => { setText(event.target.value); setError(null) }}
        className="w-full rounded-lg border border-[#7c8986] px-3 py-2.5 leading-relaxed" />
      {hasImage && (
        <div className="mt-2">
          <label htmlFor={`${id}-image`} className="mb-1 block text-sm font-medium">קישור לתמונה (לא חובה)</label>
          {/* type="text", not "url": the server's message explains a bad link, in Hebrew. */}
          <input ref={imageBox} id={`${id}-image`} type="text" inputMode="url" dir="ltr" value={image} placeholder="https://"
            aria-describedby={`${id}-error`} aria-invalid={error !== null && errorOn === 'image'} onChange={(event) => { setImage(event.target.value); setError(null) }}
            className="min-h-11 w-full rounded-lg border border-[#7c8986] px-3 text-sm" />
        </div>
      )}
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
