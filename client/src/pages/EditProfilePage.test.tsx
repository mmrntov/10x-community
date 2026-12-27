// "עריכת פרופיל" and changing the password (specs/stage-3.md).
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test } from 'vitest'
import { TOKEN_KEY } from '../api/token'
import { LOGIN, requests } from '../test/fixtures'
import { renderAt } from '../test/render'

const field = (name: string) => screen.getByLabelText(name)

describe('editing my profile', () => {
  test('only my own profile has the link to "עריכת פרופיל"', async () => {
    renderAt('/users/u2')
    await screen.findByTestId('post-count')
    expect(screen.queryByRole('link', { name: 'עריכת פרופיל' })).toBeNull()
  })

  test('the form starts with my details; saving shows on my profile', async () => {
    renderAt('/users/u1')
    await userEvent.click(await screen.findByRole('link', { name: 'עריכת פרופיל' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'עריכת פרופיל' })).toBeInTheDocument()
    expect(field('שם')).toHaveValue('דנה לוי')
    expect(field('תיאור')).toHaveValue('מפתחת Frontend, לומדת לבנות עם AI.')
    await userEvent.clear(field('שם'))
    await userEvent.type(field('שם'), 'דנה לוי-כהן')
    await userEvent.clear(field('תיאור'))
    await userEvent.type(field('תיאור'), 'תיאור חדש')
    await userEvent.click(screen.getByRole('button', { name: 'שמירה' }))
    expect(await screen.findByText('השינויים נשמרו.')).toHaveAttribute('role', 'status')
    expect(requests).toContain('PATCH /api/me')
    await userEvent.click(screen.getByRole('link', { name: 'חזרה לפרופיל' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'דנה לוי-כהן' })).toBeInTheDocument()
    expect(screen.getByTestId('bio')).toHaveTextContent('תיאור חדש')
  })

  test("the server's message for a bad picture link, and the fields stay", async () => {
    renderAt('/settings/profile')
    await screen.findByRole('heading', { level: 1, name: 'עריכת פרופיל' })
    await userEvent.clear(field('קישור לתמונה'))
    await userEvent.type(field('קישור לתמונה'), 'javascript:alert(1)')
    await userEvent.click(screen.getByRole('button', { name: 'שמירה' }))
    expect(await screen.findByText('קישור התמונה צריך להתחיל ב-https://.')).toBeInTheDocument()
    expect(field('קישור לתמונה')).toHaveValue('javascript:alert(1)')
    expect(field('קישור לתמונה')).toHaveAttribute('aria-invalid', 'true')
    // Only the field with the problem is marked.
    expect(field('שם')).toHaveAttribute('aria-invalid', 'false')
  })

  test('the bio has a counter', async () => {
    renderAt('/settings/profile')
    await screen.findByRole('heading', { level: 1, name: 'עריכת פרופיל' })
    await userEvent.clear(field('תיאור'))
    await userEvent.type(field('תיאור'), 'abc')
    expect(screen.getByText('3 / 300')).toBeInTheDocument()
    await userEvent.type(field('תיאור'), '   ')
    expect(screen.getByText('3 / 300')).toBeInTheDocument()
  })
})

describe('changing my password (bonus)', () => {
  test('with the right current password: done, and I stay signed in with the new token', async () => {
    renderAt('/settings/profile')
    await screen.findByRole('heading', { name: 'שינוי סיסמה' })
    await userEvent.type(field('סיסמה נוכחית'), LOGIN.password)
    await userEvent.type(field('סיסמה חדשה'), 'a-new-made-up-password')
    await userEvent.click(screen.getByRole('button', { name: 'שינוי סיסמה' }))
    expect(await screen.findByText('הסיסמה שונתה.')).toBeInTheDocument()
    expect(sessionStorage.getItem(TOKEN_KEY)).not.toBe('fake-token-u1')
    expect(field('סיסמה נוכחית')).toHaveValue('')
    // Still signed in: the next request works with the new token.
    await userEvent.click(screen.getByRole('link', { name: 'Feed' }))
    expect(await screen.findAllByRole('article')).not.toHaveLength(0)
  })

  test('a wrong current password: the message, and the fields are emptied', async () => {
    renderAt('/settings/profile')
    await screen.findByRole('heading', { name: 'שינוי סיסמה' })
    await userEvent.type(field('סיסמה נוכחית'), 'not-the-password')
    await userEvent.type(field('סיסמה חדשה'), 'a-new-made-up-password')
    await userEvent.click(screen.getByRole('button', { name: 'שינוי סיסמה' }))
    await waitFor(() => expect(screen.getByText('הסיסמה הנוכחית שגויה.')).toBeInTheDocument())
    expect(field('סיסמה חדשה')).toHaveValue('')
    expect(sessionStorage.getItem(TOKEN_KEY)).toBe('fake-token-u1')
  })
})
