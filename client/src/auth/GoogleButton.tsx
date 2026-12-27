import { useEffect, useRef, useState } from 'react'

type GoogleIdentity = {
  accounts: {
    id: {
      initialize(options: { client_id: string; callback: (response: { credential: string }) => void }): void
      renderButton(element: HTMLElement, options: Record<string, unknown>): void
    }
  }
}
declare global {
  interface Window {
    google?: GoogleIdentity
  }
}

/** The Client ID, or undefined when it is not set: then there is no Google button at all. */
const googleClientId = () => import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim() || undefined

let loading: Promise<void> | undefined
// Google asks to call initialize once; each button gives its handler to this ref instead.
let initializedFor: { google: GoogleIdentity; clientId: string } | undefined
let currentHandler: ((credential: string) => void) | undefined
/** Loads Google Identity Services once. */
function loadGoogle() {
  if (window.google) return Promise.resolve()
  loading ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    script.onload = () => resolve()
    script.onerror = () => {
      loading = undefined
      reject(new Error('Google script did not load'))
    }
    document.head.append(script)
  })
  return loading
}

type Props = { text: 'signin_with' | 'signup_with'; onCredential: (credential: string) => void }

/** Google's own button (specs/stage-3.md). After the user picks an account, Google gives an ID token for our server to check. */
export function GoogleButton({ text, onCredential }: Props) {
  const clientId = googleClientId()
  const box = useRef<HTMLDivElement>(null)
  const handler = useRef(onCredential)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    handler.current = onCredential
    currentHandler = (credential) => handler.current(credential)
  })

  useEffect(() => {
    if (!clientId) return
    let active = true
    loadGoogle().then(
      () => {
        if (!active || !box.current) return
        if (!window.google) return setFailed(true)
        if (initializedFor?.google !== window.google || initializedFor.clientId !== clientId) {
          window.google.accounts.id.initialize({ client_id: clientId, callback: (response) => currentHandler?.(response.credential) })
          initializedFor = { google: window.google, clientId }
        }
        window.google.accounts.id.renderButton(box.current, {
          type: 'standard', theme: 'outline', size: 'large', shape: 'rectangular', text, locale: 'he',
          width: Math.min(Math.max(box.current.offsetWidth, 200), 400),
        })
      },
      () => active && setFailed(true),
    )
    return () => {
      active = false
    }
  }, [clientId, text])

  if (!clientId) return null
  return (
    <div>
      <p className="my-3 text-center text-sm text-muted">או</p>
      <div ref={box} data-testid="google-button" className="flex min-h-11 justify-center" />
      {failed && <p className="mt-2 text-center text-sm text-muted">לא הצלחנו לטעון את הכפתור של Google. אפשר להתחבר עם דואר וסיסמה.</p>}
    </div>
  )
}
