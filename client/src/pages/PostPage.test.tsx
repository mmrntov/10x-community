import { screen, within } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { renderAt } from '../test/render'

describe('post screen', () => {
  test('shows the post and its comments, oldest first', () => {
    renderAt('/posts/p1')
    expect(screen.getAllByRole('article')).toHaveLength(1)
    expect(screen.getByRole('article')).toHaveTextContent('סיימתי היום את התרגיל')
    const list = within(screen.getByRole('region', { name: 'תגובות' })).getAllByRole('listitem')
    expect(list).toHaveLength(6)
    expect(list[0]).toHaveTextContent('כן! הוא מצא אצלי בדיקה')
    expect(list[5]).toHaveTextContent('תודה, אנסה.')
  })

  test('each comment shows its author, linked to the profile', () => {
    renderAt('/posts/p1')
    const first = within(screen.getByRole('region', { name: 'תגובות' })).getAllByRole('listitem')[0]
    expect(within(first).getByRole('link', { name: 'דנה לוי' })).toHaveAttribute('href', '/users/u1')
    expect(within(first).getByText('לפני 10 דקות')).toBeInTheDocument()
  })

  test('comments are text, and their direction follows the content', () => {
    renderAt('/posts/p1')
    const english = within(screen.getByRole('region', { name: 'תגובות' })).getAllByRole('listitem')[1]
    expect(within(english).getByText('Same here, it caught a missing edge case.')).toHaveAttribute('dir', 'auto')
  })

  test('a post without comments (criterion 9)', () => {
    renderAt('/posts/p6')
    expect(screen.getByText('עוד אין תגובות.')).toBeInTheDocument()
  })

  test('has a link back to the feed', () => {
    renderAt('/posts/p1')
    expect(screen.getByRole('link', { name: 'חזרה ל-Feed' })).toHaveAttribute('href', '/')
  })
})
