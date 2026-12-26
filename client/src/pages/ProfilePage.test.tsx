import { screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { renderAt } from '../test/render'

describe('profile screen', () => {
  test("shows the user's details and posts, newest first", () => {
    renderAt('/users/u1')
    expect(screen.getByRole('heading', { level: 1, name: 'דנה לוי' })).toBeInTheDocument()
    expect(screen.getByText('מפתחת Frontend, לומדת לבנות עם AI.')).toBeInTheDocument()
    expect(screen.getByTestId('post-count')).toHaveTextContent('3 פוסטים')
    const cards = screen.getAllByRole('article')
    expect(cards.map((card) => card.textContent?.slice(0, 40))).toHaveLength(3)
    expect(cards[0]).toHaveTextContent('שלושה דברים שלמדתי השבוע')
    expect(cards[2]).toHaveTextContent('שלום לכולם, אני דנה')
  })

  test('a user without posts (criterion 9)', () => {
    renderAt('/users/u4')
    expect(screen.getByTestId('post-count')).toHaveTextContent('0 פוסטים')
    expect(screen.getByText('עוד אין פוסטים.')).toBeInTheDocument()
    expect(screen.queryAllByRole('article')).toHaveLength(0)
  })

  test('a user without a photo or a bio (criterion 9)', () => {
    renderAt('/users/u3')
    const profile = screen.getByRole('heading', { level: 1 }).closest('section')!
    expect(profile.querySelector('[data-testid="avatar-letter"]')).toHaveTextContent('N')
    expect(profile.querySelectorAll('p')).toHaveLength(1)
  })

  test('from a profile you can reach a post (criterion 3)', () => {
    renderAt('/users/u2')
    expect(screen.getAllByRole('link', { name: /תגובות|תגובה אחת/ })[0]).toHaveAttribute('href', '/posts/p1')
  })
})
