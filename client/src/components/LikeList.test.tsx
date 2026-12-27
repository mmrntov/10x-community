// Who liked a post (specs/extras.md, section 4). In the fixtures, p1 has likes from u1, u3 and u5, in that order.
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test } from 'vitest'
import { requests, server } from '../test/fixtures'
import { renderAt } from '../test/render'

const card = (text: string) => screen.getAllByRole('article').find((item) => item.textContent?.includes(text))!
const countButton = (post: HTMLElement) => within(post).getByRole('button', { name: /מי עשה לייק$/ })

describe('who liked a post', () => {
  test('a click on the count shows the people, the latest first, each a link to the profile. Another click closes', async () => {
    renderAt('/')
    await screen.findAllByRole('article')
    const post = card('סיימתי היום את התרגיל')
    await userEvent.click(countButton(post))
    expect(countButton(post)).toHaveAttribute('aria-expanded', 'true')
    const list = await within(post).findByRole('list', { name: 'מי עשה לייק' })
    const links = within(list).getAllByRole('link')
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/users/u5', '/users/u3', '/users/u1'])
    expect(links[0]).toHaveTextContent('יוסי מזרחי')
    await userEvent.click(countButton(post))
    expect(within(post).queryByRole('list', { name: 'מי עשה לייק' })).toBeNull()
  })

  test('no likes: the count is plain text, not a button', async () => {
    renderAt('/')
    await screen.findAllByRole('article')
    const post = card('מישהו יודע איך מריצים Prisma')
    expect(within(post).getByTestId('like-count').tagName).toBe('SPAN')
  })

  test('an error shows "לא הצלחנו לטעון." and "ניסיון נוסף" loads the list', async () => {
    renderAt('/')
    await screen.findAllByRole('article')
    const post = card('סיימתי היום את התרגיל')
    server.failNext('GET', /\/likes$/)
    await userEvent.click(countButton(post))
    expect(await within(post).findByText('לא הצלחנו לטעון.')).toBeInTheDocument()
    await userEvent.click(within(post).getByRole('button', { name: 'ניסיון נוסף' }))
    expect(await within(post).findByRole('list', { name: 'מי עשה לייק' })).toBeInTheDocument()
  })

  test('after I remove my like, the open list loads again without me', async () => {
    renderAt('/')
    await screen.findAllByRole('article')
    const post = card('Just shipped my first')
    await userEvent.click(countButton(post))
    await within(post).findByRole('list', { name: 'מי עשה לייק' })
    await userEvent.click(within(post).getByRole('button', { name: /^לייק לפוסט/ }))
    await within(post).findByText('לייק אחד')
    await waitFor(() => {
      const list = within(post).getByRole('list', { name: 'מי עשה לייק' })
      expect(within(list).getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual(['/users/u2'])
    })
    expect(requests.filter((line) => line === 'GET /api/posts/p4/likes')).toHaveLength(2)
  })

  test('"טוען..." while the list loads', async () => {
    renderAt('/')
    await screen.findAllByRole('article')
    const post = card('סיימתי היום את התרגיל')
    const release = server.hold(/\/likes$/)
    await userEvent.click(countButton(post))
    expect(within(post).getByRole('status')).toHaveTextContent('טוען...')
    release()
    expect(await within(post).findByRole('list', { name: 'מי עשה לייק' })).toBeInTheDocument()
  })

  test('the list loads again only after the server saved my like', async () => {
    renderAt('/')
    await screen.findAllByRole('article')
    const post = card('Just shipped my first')
    await userEvent.click(countButton(post))
    await within(post).findByRole('list', { name: 'מי עשה לייק' })
    const release = server.hold(/\/like$/)
    await userEvent.click(within(post).getByRole('button', { name: /^לייק לפוסט/ }))
    expect(requests.filter((line) => line === 'GET /api/posts/p4/likes')).toHaveLength(1)
    release()
    await waitFor(() => expect(requests.filter((line) => line === 'GET /api/posts/p4/likes')).toHaveLength(2))
    expect(requests.indexOf('DELETE /api/posts/p4/like')).toBeLessThan(requests.lastIndexOf('GET /api/posts/p4/likes'))
  })

  test('more than 200 likes: "ועוד N" under the list', async () => {
    server.addLikes('p6', 250)
    renderAt('/')
    await screen.findAllByRole('article')
    const post = card('מישהו יודע איך מריצים Prisma')
    await userEvent.click(countButton(post))
    await within(post).findByRole('list', { name: 'מי עשה לייק' })
    expect(within(post).getAllByRole('listitem')).toHaveLength(200)
    expect(within(post).getByText('ועוד 50')).toBeInTheDocument()
  })

  test('when the last like is removed the list closes, and a new like does not open it again', async () => {
    renderAt('/')
    await screen.findAllByRole('article')
    const post = card('בניתי מסך התחברות עם Google')
    await userEvent.click(countButton(post))
    await within(post).findByRole('list', { name: 'מי עשה לייק' })
    const like = within(post).getByRole('button', { name: /^לייק לפוסט/ })
    await userEvent.click(like)
    await within(post).findByText('0 לייקים')
    expect(within(post).queryByRole('list', { name: 'מי עשה לייק' })).toBeNull()
    await userEvent.click(like)
    await within(post).findByText('לייק אחד')
    expect(within(post).queryByRole('list', { name: 'מי עשה לייק' })).toBeNull()
  })

  test('removing the last like fails: the count comes back, and the list stays closed', async () => {
    renderAt('/')
    await screen.findAllByRole('article')
    const post = card('בניתי מסך התחברות עם Google')
    await userEvent.click(countButton(post))
    await within(post).findByRole('list', { name: 'מי עשה לייק' })
    server.failNext('DELETE', /\/like$/)
    await userEvent.click(within(post).getByRole('button', { name: /^לייק לפוסט/ }))
    expect(await within(post).findByRole('alert')).toBeInTheDocument()
    expect(within(post).getByTestId('like-count')).toHaveTextContent('לייק אחד')
    expect(within(post).queryByRole('list', { name: 'מי עשה לייק' })).toBeNull()
  })
})
