import { screen, within } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { PostCard } from '../components/PostCard'
import { formatTime } from '../components/TimeAgo'
import { getFeed } from '../mocks/api'
import { renderAt } from '../test/render'

const cards = () => screen.getAllByRole('article')

describe('Feed', () => {
  test('shows every post, newest first', () => {
    renderAt('/')
    expect(cards()).toHaveLength(12)
    expect(cards()[0]).toHaveTextContent('סיימתי היום את התרגיל')
    expect(cards()[11]).toHaveTextContent('שלום לכולם, אני דנה')
  })

  test('counts on each card match the mock data (criterion 11)', () => {
    renderAt('/')
    getFeed().forEach((post, index) => {
      const likes = post.likeCount === 1 ? 'לייק אחד' : `${post.likeCount} לייקים`
      const replies = post.commentCount === 1 ? 'תגובה אחת' : `${post.commentCount} תגובות`
      expect(within(cards()[index]).getByTestId('like-count')).toHaveTextContent(likes)
      expect(within(cards()[index]).getByTestId('comment-count')).toHaveTextContent(replies)
    })
  })

  test('links lead to the post and to the author', () => {
    renderAt('/')
    const first = within(cards()[0])
    expect(first.getByRole('link', { name: /אלכסנדרה/ })).toHaveAttribute('href', '/users/u2')
    expect(first.getByTestId('comment-count')).toHaveAttribute('href', '/posts/p1')
  })

  test('shows my likes as pressed', () => {
    renderAt('/')
    expect(within(cards()[0]).getByRole('button', { name: /^לייק לפוסט של אלכסנדרה/ })).toHaveAttribute('aria-pressed', 'true')
    expect(within(cards()[5]).getByRole('button', { name: /^לייק לפוסט של/ })).toHaveAttribute('aria-pressed', 'false')
  })

  test('a user without a photo gets the first letter of their name (criterion 9)', () => {
    renderAt('/')
    const noam = cards().find((card) => card.textContent?.includes('Noam Cohen'))!
    expect(within(noam).getByTestId('avatar-letter')).toHaveTextContent('N')
  })

  test('the empty state (criterion 9)', () => {
    renderAt('/?empty=1')
    expect(screen.queryAllByRole('article')).toHaveLength(0)
    expect(screen.getByText('עוד אין פוסטים.')).toBeInTheDocument()
  })

  test('user text is shown as text, not as HTML', () => {
    const post = { ...getFeed()[0], content: '<b>bold</b><img src=x onerror=alert(1)>' }
    render(<MemoryRouter><PostCard post={post} /></MemoryRouter>)
    expect(screen.getByText(post.content)).toBeInTheDocument()
    expect(document.querySelector('article b, article img[src="x"]')).toBeNull()
  })
})

describe('relative time', () => {
  const now = new Date('2026-12-20T12:00:00Z').getTime()
  const ago = (minutes: number) => formatTime(new Date(now - minutes * 60_000), now)
  test.each([
    [0, 'עכשיו'],
    [1, 'לפני דקה'],
    [2, 'לפני שתי דקות'],
    [12, 'לפני 12 דקות'],
    [90, 'לפני שעה'],
    [120, 'לפני שעתיים'],
    [180, 'לפני 3 שעות'],
    [1440, 'אתמול'],
    [2880, 'לפני יומיים'],
    [4320, 'לפני 3 ימים'],
  ])('%i minutes ago', (minutes, text) => expect(ago(minutes)).toBe(text))
  test('older than a week shows the date', () => expect(ago(20160)).toBe('6 בדצמבר 2026'))
})
