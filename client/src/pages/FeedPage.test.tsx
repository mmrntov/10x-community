import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, test } from 'vitest'
import { getFeed } from '../api/client'
import { PostCard } from '../components/PostCard'
import { formatTime } from '../formatTime'
import { requests, server } from '../test/fixtures'
import { renderAt } from '../test/render'

const cards = () => screen.getAllByRole('article')
const loaded = () => screen.findAllByRole('article')

describe('Feed', () => {
  test('shows every post from the server, newest first', async () => {
    renderAt('/')
    expect(await loaded()).toHaveLength(12)
    expect(cards()[0]).toHaveTextContent('סיימתי היום את התרגיל')
    expect(cards()[11]).toHaveTextContent('שלום לכולם, אני דנה')
  })

  test('counts on each card match the server', async () => {
    renderAt('/')
    await loaded()
    const { items } = await getFeed()
    items.forEach((post, index) => {
      const likes = post.likeCount === 1 ? 'לייק אחד' : `${post.likeCount} לייקים`
      const replies = post.commentCount === 1 ? 'תגובה אחת' : `${post.commentCount} תגובות`
      expect(within(cards()[index]).getByTestId('like-count')).toHaveTextContent(likes)
      expect(within(cards()[index]).getByTestId('comment-count')).toHaveTextContent(replies)
    })
  })

  test('links lead to the post and to the author', async () => {
    renderAt('/')
    const first = within((await loaded())[0])
    expect(first.getByRole('link', { name: /אלכסנדרה/ })).toHaveAttribute('href', '/users/u2')
    expect(first.getByTestId('comment-count')).toHaveAttribute('href', '/posts/p1')
  })

  test('shows my likes as pressed', async () => {
    renderAt('/')
    await loaded()
    expect(within(cards()[0]).getByRole('button', { name: /^לייק לפוסט של אלכסנדרה/ })).toHaveAttribute('aria-pressed', 'true')
    expect(within(cards()[5]).getByRole('button', { name: /^לייק לפוסט של/ })).toHaveAttribute('aria-pressed', 'false')
  })

  test('a user without a photo gets the first letter of their name', async () => {
    renderAt('/')
    const noam = (await loaded()).find((card) => card.textContent?.includes('Noam Cohen'))!
    expect(within(noam).getByTestId('avatar-letter')).toHaveTextContent('N')
  })

  test('an empty feed', async () => {
    server.removeAllPosts()
    renderAt('/')
    expect(await screen.findByText('עוד אין פוסטים.')).toBeInTheDocument()
    expect(screen.queryAllByRole('article')).toHaveLength(0)
  })

  test('user text is shown as text, not as HTML', async () => {
    const post = { ...(await getFeed()).items[0], content: '<b>bold</b><img src=x onerror=alert(1)>' }
    render(<MemoryRouter><PostCard post={post} onChange={() => {}} onDeleted={() => {}} /></MemoryRouter>)
    expect(screen.getByText(post.content)).toBeInTheDocument()
    expect(document.querySelector('article b, article img[src="x"]')).toBeNull()
  })
})

describe('loading and errors (specs/stage-2.md)', () => {
  test('"טוען..." while the server has not answered', async () => {
    const release = server.hold()
    renderAt('/')
    expect(screen.getByRole('status')).toHaveTextContent('טוען...')
    release()
    expect(await loaded()).toHaveLength(12)
    expect(screen.queryByText('טוען...')).toBeNull()
  })

  test('a server error shows the message and "ניסיון נוסף", which loads again', async () => {
    server.failNext('GET', /^\/api\/posts$/)
    renderAt('/')
    expect(await screen.findByText('לא הצלחנו לטעון. בדקו שהשרת פועל.')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'ניסיון נוסף' }))
    expect(await loaded()).toHaveLength(12)
  })

  test('a server that is not running: the same message, and retry works once it is back', async () => {
    server.goDown()
    renderAt('/')
    expect(await screen.findByText('לא הצלחנו לטעון. בדקו שהשרת פועל.')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'הפרופיל שלי' })).toBeNull()
    server.comeBack()
    await userEvent.click(screen.getByRole('button', { name: 'ניסיון נוסף' }))
    expect(await loaded()).toHaveLength(12)
    expect(await screen.findByRole('link', { name: 'הפרופיל שלי' })).toHaveAttribute('href', '/users/u1')
  })

  test('if checking who is signed in fails, an error with a working retry', async () => {
    server.failNext('GET', /^\/api\/me$/)
    renderAt('/')
    expect(await screen.findByText('לא הצלחנו לטעון. בדקו שהשרת פועל.')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'ניסיון נוסף' }))
    expect(await loaded()).toHaveLength(12)
    expect(screen.getByRole('link', { name: 'הפרופיל שלי' })).toHaveAttribute('href', '/users/u1')
  })

  test('the browser never sends a user id', async () => {
    renderAt('/')
    await loaded()
    expect(requests.every((line) => !/userId|authorId/.test(line))).toBe(true)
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
