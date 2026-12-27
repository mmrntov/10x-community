import { useState } from 'react'
import { Link } from 'react-router'
import { changePassword, updateMe } from '../api/client'
import { useMe } from '../api/meContext'
import type { Me } from '../api/types'
import { errorMessage } from '../errorMessage'
import { useTitle } from '../useTitle'

const input = 'w-full min-h-11 rounded-lg border border-[#7c8986] px-3 py-2'
const button = 'min-h-11 rounded-lg bg-brand px-6 font-medium text-white hover:bg-brand-dark disabled:opacity-60'

/** "עריכת פרופיל": only my own name, picture and bio (specs/stage-3.md). Bonus: changing the password. */
export function EditProfilePage() {
  useTitle('עריכת פרופיל')
  const { me } = useMe()
  if (!me) return null
  return (
    <>
      <Link to={`/users/${me.id}`} className="mb-2 inline-flex min-h-11 items-center font-medium text-brand underline underline-offset-4">חזרה לפרופיל</Link>
      <h1 className="mb-4 text-2xl font-semibold">עריכת פרופיל</h1>
      <ProfileForm me={me} />
      {me.hasPassword && <PasswordForm />}
    </>
  )
}

function useForm() {
  const [sending, setSending] = useState(false)
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)
  async function run(action: () => Promise<string>) {
    if (sending) return
    setSending(true)
    setMessage(null)
    try {
      setMessage({ ok: true, text: await action() })
    } catch (failure) {
      setMessage({ ok: false, text: errorMessage(failure) })
    } finally {
      setSending(false)
    }
  }
  return { sending, message, run }
}

/** Two fixed regions, so screen readers read both a confirmation and an error. */
function Message({ id, message }: { id: string; message: { ok: boolean; text: string } | null }) {
  return (
    <>
      <p role="status" className="text-sm font-medium text-brand empty:hidden">{message?.ok ? message.text : ''}</p>
      <p id={id} role="alert" className="text-sm font-medium text-danger empty:hidden">{message && !message.ok ? message.text : ''}</p>
    </>
  )
}

/** Which field an error belongs to, from the server's message; none for errors like "the server did not answer". */
function fieldOf(message: { ok: boolean; text: string } | null, fields: Record<string, string[]>) {
  if (!message || message.ok) return undefined
  return Object.keys(fields).find((field) => fields[field].some((start) => message.text.startsWith(start)))
}

function ProfileForm({ me }: { me: Me }) {
  const { update } = useMe()
  const [values, setValues] = useState({ name: me.name, avatarUrl: me.avatarUrl ?? '', bio: me.bio ?? '' })
  const { sending, message, run } = useForm()
  const set = (name: keyof typeof values) => (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setValues((current) => ({ ...current, [name]: event.target.value }))
  const wrong = fieldOf(message, { name: ['צריך לכתוב שם', 'השם'], avatarUrl: ['קישור התמונה'], bio: ['התיאור'] })
  const describe = (field: string, hint?: string) => [hint, wrong === field && 'profile-message'].filter(Boolean).join(' ') || undefined
  const bioLength = values.bio.trim().length

  return (
    <form noValidate className="mb-6 space-y-4 rounded-xl bg-card p-4"
      onSubmit={(event) => {
        event.preventDefault()
        void run(async () => {
          const saved = await updateMe(values)
          update(saved)
          // Show what the server saved (trimmed; an empty bio is no bio).
          setValues({ name: saved.name, avatarUrl: saved.avatarUrl ?? '', bio: saved.bio ?? '' })
          return 'השינויים נשמרו.'
        })
      }}>
      <div>
        <label htmlFor="p-name" className="mb-1 block font-medium">שם</label>
        <input id="p-name" value={values.name} onChange={set('name')} autoComplete="name" dir="auto"
          aria-invalid={wrong === 'name'} aria-describedby={describe('name')} className={input} />
      </div>
      <div>
        <label htmlFor="p-avatar" className="mb-1 block font-medium">קישור לתמונה</label>
        <input id="p-avatar" type="url" value={values.avatarUrl} onChange={set('avatarUrl')} dir="ltr" inputMode="url"
          aria-invalid={wrong === 'avatarUrl'} aria-describedby={describe('avatarUrl', 'p-avatar-hint')} className={input} />
        <p id="p-avatar-hint" className="mt-1 text-sm text-muted">כתובת שמתחילה ב-https://. אפשר להשאיר ריק.</p>
      </div>
      <div>
        <label htmlFor="p-bio" className="mb-1 block font-medium">תיאור</label>
        <textarea id="p-bio" value={values.bio} onChange={set('bio')} rows={3} dir="auto"
          aria-invalid={wrong === 'bio'} aria-describedby={describe('bio', 'p-bio-count')} className="w-full rounded-lg border border-[#7c8986] px-3 py-2.5 leading-relaxed" />
        {/* Counted like the server: without the spaces at the ends. */}
        <p id="p-bio-count" dir="ltr" className={`text-end text-sm ${bioLength > 300 ? 'font-medium text-danger' : 'text-muted'}`}>{bioLength} / 300</p>
      </div>
      <button disabled={sending} className={button}>{sending ? 'רגע...' : 'שמירה'}</button>
      <Message id="profile-message" message={message} />
    </form>
  )
}

function PasswordForm() {
  const { update, me } = useMe()
  const [values, setValues] = useState({ currentPassword: '', newPassword: '' })
  const { sending, message, run } = useForm()
  const wrong = fieldOf(message, { currentPassword: ['הסיסמה הנוכחית'], newPassword: ['הסיסמה צריכה', 'הסיסמה יכולה'] })

  return (
    <form noValidate className="space-y-4 rounded-xl bg-card p-4"
      onSubmit={(event) => {
        event.preventDefault()
        void run(async () => {
          try {
            const { token } = await changePassword(values.currentPassword, values.newPassword)
            // Every older token stopped working; this one keeps me signed in.
            if (me) update(me, token)
            return 'הסיסמה שונתה.'
          } finally {
            setValues({ currentPassword: '', newPassword: '' })
          }
        })
      }}>
      <h2 className="text-lg font-semibold">שינוי סיסמה</h2>
      {(['currentPassword', 'newPassword'] as const).map((name) => (
        <div key={name}>
          <label htmlFor={`pw-${name}`} className="mb-1 block font-medium">{name === 'currentPassword' ? 'סיסמה נוכחית' : 'סיסמה חדשה'}</label>
          <input id={`pw-${name}`} type="password" dir="ltr" value={values[name]}
            autoComplete={name === 'currentPassword' ? 'current-password' : 'new-password'}
            onChange={(event) => setValues((current) => ({ ...current, [name]: event.target.value }))}
            aria-invalid={wrong === name} aria-describedby={[name === 'newPassword' && 'pw-hint', wrong === name && 'password-message'].filter(Boolean).join(' ') || undefined}
            className={input} />
          {name === 'newPassword' && <p id="pw-hint" className="mt-1 text-sm text-muted">לפחות 8 תווים. אחרי השינוי, לשוניות אחרות יצטרכו להתחבר שוב.</p>}
        </div>
      ))}
      <button disabled={sending} className={button}>{sending ? 'רגע...' : 'שינוי סיסמה'}</button>
      <Message id="password-message" message={message} />
    </form>
  )
}
