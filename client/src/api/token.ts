// The sign-in token lives in sessionStorage only (specs/stage-3.md): it survives a refresh, and goes when the tab closes.
// Any script on the page can read it, so user text is always shown as text, never as HTML.
export const TOKEN_KEY = 'rshet-10x-token'

export function getToken(): string | null {
  try {
    return sessionStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function saveToken(token: string) {
  try {
    sessionStorage.setItem(TOKEN_KEY, token)
  } catch {
    // Storage can be blocked; the user then stays signed in only until the next refresh.
  }
}

export function clearToken() {
  try {
    sessionStorage.removeItem(TOKEN_KEY)
  } catch {
    // Nothing to clear.
  }
}

/** Called when the server says the token is no longer valid (expired, revoked or changed). */
const expiredListeners = new Set<() => void>()
export function onSessionExpired(listener: () => void) {
  expiredListeners.add(listener)
  return () => {
    expiredListeners.delete(listener)
  }
}
export const sessionExpired = () => expiredListeners.forEach((listener) => listener())
