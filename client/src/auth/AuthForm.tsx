import { useState } from 'react'
import { Link, useLocation } from 'react-router'
import { useMe } from '../api/meContext'
import type { AuthResult } from '../api/types'
import { errorMessage } from '../errorMessage'
import { GoogleButton } from './GoogleButton'

const input = 'w-full min-h-11 rounded-lg border border-[#7c8986] px-3 py-2'

export type Field = { name: string; label: string; type: 'text' | 'email' | 'password'; autoComplete: string; hint?: string; maxLength?: number }

type Props = {
  title: string
  fields: Field[]
  submitLabel: string
  notice?: string
  onSubmit: (values: Record<string, string>) => Promise<AuthResult>
  footer: { text: string; link: string; to: string }
  /** The Google button, and what to send with its ID token (e.g. the invite code on sign-up). */
  google?: { text: 'signin_with' | 'signup_with'; send: (credential: string, values: Record<string, string>) => Promise<AuthResult> }
  children?: React.ReactNode
}

/** The frame of "התחברות" and "הרשמה". On an error the server's message shows, and every field but the password stays. */
export function AuthForm({ title, fields, submitLabel, notice, onSubmit, footer, google, children }: Props) {
  const { signIn } = useMe()
  // Keeps the screen to return to when moving between sign-in and sign-up.
  const returnTo = useLocation().state
  const [values, setValues] = useState<Record<string, string>>(() => Object.fromEntries(fields.map((field) => [field.name, ''])))
  const [error, setError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    await send(() => onSubmit(values))
  }

  async function send(call: () => Promise<AuthResult>) {
    if (sending) return
    setSending(true)
    setError(null)
    try {
      const { token, user } = await call()
      signIn(token, user)
    } catch (failure) {
      setError(errorMessage(failure))
      setValues((current) => ({ ...current, password: '' }))
      setSending(false)
    }
  }

  return (
    <main className="mx-auto max-w-[420px] px-4 py-10">
      <p className="mb-6 text-center text-2xl font-semibold text-brand"><bdi dir="ltr">10×</bdi> רשת</p>
      <form onSubmit={submit} noValidate className="space-y-4 rounded-xl bg-card p-5">
        <h1 className="text-xl font-semibold">{title}</h1>
        {notice && <p role="status" className="rounded-lg bg-paper p-3 text-sm font-medium">{notice}</p>}
        {fields.map((field) => (
          <div key={field.name}>
            <label htmlFor={`f-${field.name}`} className="mb-1 block font-medium">{field.label}</label>
            <input id={`f-${field.name}`} name={field.name} type={field.type} autoComplete={field.autoComplete} dir={field.type === 'text' ? 'auto' : 'ltr'}
              maxLength={field.maxLength} value={values[field.name]} aria-invalid={error !== null}
              aria-describedby={[field.hint && `h-${field.name}`, error && 'form-error'].filter(Boolean).join(' ') || undefined}
              onChange={(event) => setValues((current) => ({ ...current, [field.name]: event.target.value }))}
              className={input} />
            {field.hint && <p id={`h-${field.name}`} className="mt-1 text-sm text-muted">{field.hint}</p>}
          </div>
        ))}
        <button disabled={sending} className="min-h-11 w-full rounded-lg bg-brand px-6 font-medium text-white hover:bg-brand-dark disabled:opacity-60">
          {sending ? 'רגע...' : submitLabel}
        </button>
        {google && <GoogleButton text={google.text} onCredential={(credential) => send(() => google.send(credential, values))} />}
        <p id="form-error" role="alert" className="text-sm font-medium text-danger empty:hidden">{error}</p>
        {children}
      </form>
      <p className="mt-4 text-center">
        {footer.text}{' '}
        <Link to={footer.to} state={returnTo} className="inline-flex min-h-11 items-center font-medium text-brand underline underline-offset-4">{footer.link}</Link>
      </p>
    </main>
  )
}
