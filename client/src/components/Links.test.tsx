// Clickable links in posts, comments and the profile description (specs/extras.md, section 2).
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test } from 'vitest'
import { server } from '../test/fixtures'
import { renderAt } from '../test/render'

const card = (text: string) => screen.getAllByRole('article').find((item) => item.textContent?.includes(text))!

describe('links', () => {
  test('an address in a post opens in a new tab, and HTML stays text', async () => {
    server.addPost('ראו https://react.dev/learn. וגם <b>x</b> ו-javascript:alert(1)')
    renderAt('/')
    const link = await screen.findByRole('link', { name: 'https://react.dev/learn' })
    expect(link).toHaveAttribute('href', 'https://react.dev/learn')
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer nofollow')
    const post = card('react.dev')
    expect(post).toHaveTextContent('<b>x</b> ו-javascript:alert(1)')
    expect(post.querySelector('b')).toBeNull()
    expect(within(post).queryByRole('link', { name: /javascript/ })).toBeNull()
  })

  test('a click on the text of a post with a link still opens the post', async () => {
    server.addPost('ראו https://react.dev')
    renderAt('/')
    await userEvent.click(await screen.findByText(/^ראו/))
    expect(await screen.findByRole('heading', { name: 'תגובות' })).toBeInTheDocument()
  })

  test('a post without a link is still one link to the post', async () => {
    renderAt('/')
    const post = await screen.findByText(/^שאלה לכולם/)
    expect(post.closest('a')).toHaveAttribute('href', '/posts/p8')
  })

  test('an address in a new comment is a link', async () => {
    renderAt('/posts/p8')
    await userEvent.type(await screen.findByRole('textbox', { name: 'תגובה חדשה' }), 'יש כאן הסבר: https://tailwindcss.com')
    await userEvent.click(screen.getByRole('button', { name: 'שליחה' }))
    expect(await screen.findByRole('link', { name: 'https://tailwindcss.com' })).toHaveAttribute('target', '_blank')
  })

  test('an address in the profile description is a link', async () => {
    renderAt('/settings/profile')
    const bio = await screen.findByLabelText('תיאור')
    await userEvent.clear(bio)
    await userEvent.type(bio, 'האתר שלי: https://dana.dev')
    await userEvent.click(screen.getByRole('button', { name: 'שמירה' }))
    await screen.findByText('השינויים נשמרו.')
    await userEvent.click(screen.getByRole('link', { name: 'חזרה לפרופיל' }))
    const link = await screen.findByRole('link', { name: 'https://dana.dev' })
    expect(screen.getByTestId('bio')).toContainElement(link)
  })
})
