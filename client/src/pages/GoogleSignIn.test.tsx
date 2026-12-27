// The Google button (specs/stage-3.md). Google is never loaded: `window.google` is a stand-in that answers at once.
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { TOKEN_KEY } from '../api/token'
import { INVITE_CODE, requests } from '../test/fixtures'
import { renderAt } from '../test/render'

/** A stand-in for Google's button: clicking it "picks" the account behind `credential`. */
function fakeGoogle(credential: string) {
  window.google = {
    accounts: {
      id: {
        initialize: vi.fn(({ callback }) => {
          ;(window as unknown as { pick: () => void }).pick = () => callback({ credential })
        }),
        renderButton: vi.fn((element: HTMLElement) => {
          const button = document.createElement('button')
          button.type = 'button'
          button.textContent = 'Google'
          button.onclick = () => (window as unknown as { pick: () => void }).pick()
          element.append(button)
        }),
      },
    },
  }
}

beforeEach(() => {
  sessionStorage.removeItem(TOKEN_KEY)
  vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'test-client-id.apps.googleusercontent.com')
})
afterEach(() => {
  vi.unstubAllEnvs()
  delete window.google
})

describe('the Google button', () => {
  test('is not shown without a Client ID, and the rest of sign-in works', async () => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', '')
    renderAt('/login')
    expect(screen.getByRole('heading', { name: 'התחברות' })).toBeInTheDocument()
    expect(screen.queryByTestId('google-button')).toBeNull()
  })

  test('is set up with our Client ID', async () => {
    fakeGoogle('google-dana')
    renderAt('/login')
    await screen.findByRole('button', { name: 'Google' })
    expect(window.google!.accounts.id.initialize).toHaveBeenCalledWith(expect.objectContaining({ client_id: 'test-client-id.apps.googleusercontent.com' }))
  })

  test('an existing member signs in and reaches the Feed', async () => {
    fakeGoogle('google-dana')
    renderAt('/login')
    await userEvent.click(await screen.findByRole('button', { name: 'Google' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Feed' })).toBeInTheDocument()
    expect(sessionStorage.getItem(TOKEN_KEY)).toMatch(/^fake-token-u1-/)
    expect(requests).toContain('POST /api/auth/google')
  })

  test('a new account from sign-in: the server asks for an invite code', async () => {
    fakeGoogle('google-new')
    renderAt('/login')
    await userEvent.click(await screen.findByRole('button', { name: 'Google' }))
    expect(await screen.findByText('כדי להצטרף צריך קוד הזמנה. הכניסו אותו במסך ההרשמה.')).toBeInTheDocument()
  })

  test('on sign-up, the invite code typed in the form goes with the Google sign-in', async () => {
    fakeGoogle('google-new')
    renderAt('/register')
    await userEvent.type(screen.getByLabelText('קוד הזמנה'), INVITE_CODE.toLowerCase())
    await userEvent.click(await screen.findByRole('button', { name: 'Google' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Feed' })).toBeInTheDocument()
  })

  test('on sign-up, a wrong invite code: the message', async () => {
    fakeGoogle('google-new')
    renderAt('/register')
    await userEvent.type(screen.getByLabelText('קוד הזמנה'), 'WRONG')
    await userEvent.click(await screen.findByRole('button', { name: 'Google' }))
    expect(await screen.findByText('קוד ההזמנה לא תקין, או שפג תוקפו.')).toBeInTheDocument()
  })

  test('an ID token the server refuses: the message', async () => {
    fakeGoogle('something-else')
    renderAt('/login')
    await userEvent.click(await screen.findByRole('button', { name: 'Google' }))
    expect(await screen.findByText('ההתחברות עם Google נכשלה. נסו שוב.')).toBeInTheDocument()
  })
})
