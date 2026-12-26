import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test } from 'vitest'
import { server } from '../test/fixtures'
import { renderAt } from '../test/render'

const comments = async () => within(await screen.findByRole('region', { name: 'תגובות' }))

describe('post screen', () => {
  test('shows the post and its comments, oldest first', async () => {
    renderAt('/posts/p1')
    const list = (await comments()).getAllByRole('listitem')
    expect(screen.getAllByRole('article')).toHaveLength(1)
    expect(screen.getByRole('article')).toHaveTextContent('סיימתי היום את התרגיל')
    expect(list).toHaveLength(6)
    expect(list[0]).toHaveTextContent('כן! הוא מצא אצלי בדיקה')
    expect(list[5]).toHaveTextContent('תודה, אנסה.')
  })

  test('each comment shows its author, linked to the profile', async () => {
    renderAt('/posts/p1')
    const first = (await comments()).getAllByRole('listitem')[0]
    expect(within(first).getByRole('link', { name: 'דנה לוי' })).toHaveAttribute('href', '/users/u1')
    expect(within(first).getByText('לפני 10 דקות')).toBeInTheDocument()
  })

  test('comments are text, and their direction follows the content', async () => {
    renderAt('/posts/p1')
    const english = (await comments()).getAllByRole('listitem')[1]
    expect(within(english).getByText('Same here, it caught a missing edge case.')).toHaveAttribute('dir', 'auto')
  })

  test('a post without comments', async () => {
    renderAt('/posts/p6')
    expect(await screen.findByText('עוד אין תגובות.')).toBeInTheDocument()
  })

  test('has a link back to the feed', async () => {
    renderAt('/posts/p1')
    await comments()
    expect(screen.getByRole('link', { name: 'חזרה ל-Feed' })).toHaveAttribute('href', '/')
  })

  test('loading, then an error with a working retry', async () => {
    server.failNext('GET', /\/comments$/)
    const release = server.hold()
    renderAt('/posts/p1')
    expect(screen.getByRole('status')).toHaveTextContent('טוען...')
    release()
    expect(await screen.findByText('לא הצלחנו לטעון. בדקו שהשרת פועל.')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'ניסיון נוסף' }))
    expect((await comments()).getAllByRole('listitem')).toHaveLength(6)
  })
})
