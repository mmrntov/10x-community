// Sign-in, sign-up, sign-out and an expired sign-in (specs/stage-3.md). Made-up details only.
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test } from 'vitest'
import { requestTimeout } from '../api/client'
import { TOKEN_KEY } from '../api/token'
import { INVITE_CODE, LOGIN, requests, server } from '../test/fixtures'
import { renderAt } from '../test/render'

const field = (name: string) => screen.getByLabelText(name)
const signedOut = () => sessionStorage.removeItem(TOKEN_KEY)

async function fillLogin(email: string, password: string) {
  await userEvent.type(field('דואר'), email)
  await userEvent.type(field('סיסמה'), password)
  await userEvent.click(screen.getByRole('button', { name: 'התחברות' }))
}

describe('a guest', () => {
  test('any address leads to sign-in, without the navigation, and no data is asked for', async () => {
    signedOut()
    renderAt('/users/u2')
    expect(await screen.findByRole('heading', { name: 'התחברות' })).toBeInTheDocument()
    expect(screen.queryByRole('navigation')).toBeNull()
    expect(requests).toEqual([])
  })

  test('after signing in, goes back to the address they opened', async () => {
    signedOut()
    renderAt('/posts/p1')
    await screen.findByRole('heading', { name: 'התחברות' })
    await fillLogin(LOGIN.email, LOGIN.password)
    expect(await screen.findByRole('heading', { name: /פוסט של/ })).toBeInTheDocument()
    expect(sessionStorage.getItem(TOKEN_KEY)).toMatch(/^fake-token-u1-/)
  })

  test('a wrong password: the message, the address stays and the password is emptied', async () => {
    signedOut()
    renderAt('/login')
    await fillLogin(LOGIN.email, 'not-the-password')
    expect(await screen.findByText('הדואר או הסיסמה שגויים.')).toBeInTheDocument()
    expect(field('דואר')).toHaveValue(LOGIN.email)
    expect(field('סיסמה')).toHaveValue('')
    // A failed sign-in is not an expired one.
    expect(screen.queryByText('פג תוקף ההתחברות. התחברו שוב.')).toBeNull()
  })
})

describe('a server that does not answer', () => {
  test('sign-in: the button comes back, with a message', async () => {
    signedOut()
    requestTimeout.ms = 50
    renderAt('/login')
    server.hold()
    await fillLogin(LOGIN.email, LOGIN.password)
    expect(await screen.findByText('השרת לא ענה. נסו שוב.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'התחברות' })).toBeEnabled()
  })

  test('sign-up: the button comes back, with a message, and the fields stay', async () => {
    signedOut()
    requestTimeout.ms = 50
    renderAt('/register')
    server.hold()
    await userEvent.type(field('שם'), 'חברה חדשה')
    await userEvent.type(field('דואר'), 'new-member@example.com')
    await userEvent.type(field('סיסמה'), 'a-long-made-up-password')
    await userEvent.type(field('קוד הזמנה'), INVITE_CODE)
    await userEvent.click(screen.getByRole('button', { name: 'הרשמה' }))
    expect(await screen.findByText('השרת לא ענה. נסו שוב.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'הרשמה' })).toBeEnabled()
    expect(field('קוד הזמנה')).toHaveValue(INVITE_CODE)
  })
})

describe('registration', () => {
  async function fillRegister(values: { name?: string; email?: string; password?: string; inviteCode?: string }) {
    const all = { name: 'חברה חדשה', email: 'new-member@example.com', password: 'a-long-made-up-password', inviteCode: INVITE_CODE, ...values }
    await userEvent.type(field('שם'), all.name)
    await userEvent.type(field('דואר'), all.email)
    await userEvent.type(field('סיסמה'), all.password)
    await userEvent.type(field('קוד הזמנה'), all.inviteCode)
    await userEvent.click(screen.getByRole('button', { name: 'הרשמה' }))
  }

  test('a new member is signed in and reaches the Feed', async () => {
    signedOut()
    renderAt('/register')
    expect(screen.getByText(/15 תווים לפחות/)).toBeInTheDocument()
    await fillRegister({})
    expect(await screen.findByRole('heading', { level: 1, name: 'Feed' })).toBeInTheDocument()
  })

  test.each([
    ['a short password', { password: 'short' }, 'הסיסמה צריכה להיות באורך 8 תווים לפחות.'],
    ['a wrong invite code', { inviteCode: 'WRONG' }, 'קוד ההזמנה לא תקין, או שפג תוקפו.'],
    ['an address that is already registered', { email: LOGIN.email }, 'הכתובת כבר רשומה. אפשר להתחבר.'],
  ])('%s: the message from the server, and the other fields stay', async (_name, values, message) => {
    signedOut()
    renderAt('/register')
    await fillRegister(values)
    expect(await screen.findByText(message)).toBeInTheDocument()
    expect(field('שם')).toHaveValue('חברה חדשה')
    expect(field('סיסמה')).toHaveValue('')
  })

  test('going through sign-up and back keeps the screen to return to', async () => {
    signedOut()
    renderAt('/posts/p1')
    await screen.findByRole('heading', { name: 'התחברות' })
    await userEvent.click(screen.getByRole('link', { name: 'הרשמה' }))
    await userEvent.click(screen.getByRole('link', { name: 'התחברות' }))
    await fillLogin(LOGIN.email, LOGIN.password)
    expect(await screen.findByRole('heading', { name: /פוסט של/ })).toBeInTheDocument()
  })

  test('the fields are marked as wrong and point to the message', async () => {
    signedOut()
    renderAt('/login')
    await fillLogin(LOGIN.email, 'not-the-password')
    await screen.findByText('הדואר או הסיסמה שגויים.')
    expect(field('דואר')).toHaveAttribute('aria-invalid', 'true')
    expect(field('דואר')).toHaveAccessibleDescription('הדואר או הסיסמה שגויים.')
  })

  test('the two screens link to each other', async () => {
    signedOut()
    renderAt('/login')
    await userEvent.click(screen.getByRole('link', { name: 'הרשמה' }))
    expect(screen.getByRole('heading', { name: 'הרשמה' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('link', { name: 'התחברות' }))
    expect(screen.getByRole('heading', { name: 'התחברות' })).toBeInTheDocument()
  })
})

describe('a member', () => {
  test('opening sign-in goes to the Feed', async () => {
    renderAt('/login')
    expect(await screen.findByRole('heading', { level: 1, name: 'Feed' })).toBeInTheDocument()
  })

  test('stays signed in after a refresh: the token is in sessionStorage, and only in the header', async () => {
    renderAt('/')
    await screen.findAllByRole('article')
    expect(sessionStorage.getItem(TOKEN_KEY)).toBe('fake-token-u1')
    expect(requests.every((line) => !line.includes('token'))).toBe(true)
  })

  test('"יציאה" tells the server, deletes the token and shows sign-in', async () => {
    renderAt('/')
    await screen.findAllByRole('article')
    await userEvent.click(within(screen.getByRole('navigation', { name: 'ניווט ראשי' })).getByRole('button', { name: 'יציאה' }))
    expect(await screen.findByRole('heading', { name: 'התחברות' })).toBeInTheDocument()
    expect(sessionStorage.getItem(TOKEN_KEY)).toBeNull()
    expect(requests).toContain('POST /api/auth/logout')
  })

  test('signing out works even when the server does not answer', async () => {
    renderAt('/')
    await screen.findAllByRole('article')
    server.goDown()
    await userEvent.click(within(screen.getByRole('navigation', { name: 'ניווט ראשי' })).getByRole('button', { name: 'יציאה' }))
    expect(await screen.findByRole('heading', { name: 'התחברות' })).toBeInTheDocument()
    expect(sessionStorage.getItem(TOKEN_KEY)).toBeNull()
  })
})

describe('the sign-in expires while in use', () => {
  test('the next request goes to sign-in with a message, and afterwards back to the same screen', async () => {
    renderAt('/posts/p1')
    const post = await screen.findByRole('article')
    server.expireTokens()
    await userEvent.click(within(post).getByRole('button', { name: /^לייק לפוסט/ }))
    expect(await screen.findByText('פג תוקף ההתחברות. התחברו שוב.')).toBeInTheDocument()
    expect(sessionStorage.getItem(TOKEN_KEY)).toBeNull()
    await fillLogin(LOGIN.email, LOGIN.password)
    expect(await screen.findByRole('heading', { name: /פוסט של/ })).toBeInTheDocument()
  })

  test('opening the site with a token the server no longer accepts: the same message', async () => {
    server.expireTokens()
    renderAt('/')
    expect(await screen.findByText('פג תוקף ההתחברות. התחברו שוב.')).toBeInTheDocument()
    await waitFor(() => expect(sessionStorage.getItem(TOKEN_KEY)).toBeNull())
  })
})
