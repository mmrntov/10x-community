// Following and the personal Feed (specs/stage-3.md). At the start דנה (u1) follows אלכסנדרה (u2).
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test } from 'vitest'
import { requests, server } from '../test/fixtures'
import { renderAt } from '../test/render'

const tabs = () => within(screen.getByRole('navigation', { name: 'איזה Feed' }))

describe('the profile', () => {
  test('shows followers and following, and "מעקב פעיל" for someone I follow', async () => {
    renderAt('/users/u2')
    expect(await screen.findByTestId('follow-counts')).toHaveTextContent('עוקב אחד · 0 במעקב')
    expect(screen.getByRole('button', { name: 'מעקב פעיל' })).toBeInTheDocument()
  })

  test('"מעקב" follows, and a second click stops; the count follows the server', async () => {
    renderAt('/users/u3')
    await userEvent.click(await screen.findByRole('button', { name: 'מעקב' }))
    expect(await screen.findByRole('button', { name: 'מעקב פעיל' })).toBeInTheDocument()
    expect(screen.getByTestId('follow-counts')).toHaveTextContent('עוקב אחד')
    await userEvent.click(screen.getByRole('button', { name: 'מעקב פעיל' }))
    expect(await screen.findByRole('button', { name: 'מעקב' })).toBeInTheDocument()
    expect(screen.getByTestId('follow-counts')).toHaveTextContent('0 עוקבים')
    expect(requests).toEqual(expect.arrayContaining(['PUT /api/users/u3/follow', 'DELETE /api/users/u3/follow']))
  })

  test('my own profile has no follow button', async () => {
    renderAt('/users/u1')
    await screen.findByTestId('follow-counts')
    expect(screen.queryByRole('button', { name: /^מעקב/ })).toBeNull()
  })

  test('a failed follow shows the message and changes nothing', async () => {
    renderAt('/users/u3')
    server.failNext('PUT', /\/follow$/)
    await userEvent.click(await screen.findByRole('button', { name: 'מעקב' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('משהו השתבש. נסה שוב.')
    expect(screen.getByRole('button', { name: 'מעקב' })).toBeInTheDocument()
  })
})

describe('the Feed tabs', () => {
  test('a late next page from "כולם" does not land in "אני עוקב"', async () => {
    server.addOldPosts(15)
    renderAt('/')
    await screen.findAllByRole('article')
    // Only the next page waits: the personal Feed loads first, then the late page arrives.
    const release = server.hold(/cursor=/)
    await userEvent.click(screen.getByRole('button', { name: 'טעינת פוסטים נוספים' }))
    await userEvent.click(tabs().getByRole('link', { name: 'אני עוקב' }))
    await waitFor(() => expect(requests).toContain('GET /api/feed/following'))
    await waitFor(() => expect(screen.getAllByRole('article').every((card) => card.textContent?.includes('אלכסנדרה'))).toBe(true))
    const shown = screen.getAllByRole('article').length
    release()
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(screen.getAllByRole('article')).toHaveLength(shown)
    expect(screen.getAllByRole('article').every((card) => card.textContent?.includes('אלכסנדרה'))).toBe(true)
  })

  test('"כולם" is first, with the new post box; "אני עוקב" has only posts by people I follow', async () => {
    renderAt('/')
    expect(await screen.findAllByRole('article')).toHaveLength(12)
    expect(tabs().getByRole('link', { name: 'כולם' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('textbox', { name: 'פוסט חדש' })).toBeInTheDocument()
    await userEvent.click(tabs().getByRole('link', { name: 'אני עוקב' }))
    await waitFor(() => expect(requests).toContain('GET /api/feed/following'))
    const cards = await screen.findAllByRole('article')
    expect(cards.length).toBeGreaterThan(0)
    expect(cards.every((card) => card.textContent?.includes('אלכסנדרה'))).toBe(true)
    expect(screen.queryByRole('textbox', { name: 'פוסט חדש' })).toBeNull()
    expect(tabs().getByRole('link', { name: 'אני עוקב' })).toHaveAttribute('aria-current', 'page')
  })

  test('after Follow the posts appear in "אני עוקב", after Unfollow they go', async () => {
    renderAt('/users/u3')
    await userEvent.click(await screen.findByRole('button', { name: 'מעקב' }))
    await screen.findByRole('button', { name: 'מעקב פעיל' })
    await userEvent.click(screen.getByRole('link', { name: 'Feed' }))
    await userEvent.click(await screen.findByRole('link', { name: 'אני עוקב' }))
    await waitFor(() => expect(screen.getAllByRole('article').some((card) => card.textContent?.includes('Noam Cohen'))).toBe(true))
    await userEvent.click(within(screen.getAllByRole('article').find((card) => card.textContent?.includes('Noam Cohen'))!).getByRole('link', { name: 'Noam Cohen' }))
    await userEvent.click(await screen.findByRole('button', { name: 'מעקב פעיל' }))
    await screen.findByRole('button', { name: 'מעקב' })
    await userEvent.click(screen.getByRole('link', { name: 'Feed' }))
    await userEvent.click(await screen.findByRole('link', { name: 'אני עוקב' }))
    await waitFor(() => expect(screen.getAllByRole('article').length).toBeGreaterThan(0))
    expect(screen.getAllByRole('article').some((card) => card.textContent?.includes('Noam Cohen'))).toBe(false)
  })

  test('following nobody: the message about following', async () => {
    renderAt('/users/u2')
    await userEvent.click(await screen.findByRole('button', { name: 'מעקב פעיל' }))
    await screen.findByRole('button', { name: 'מעקב' })
    await userEvent.click(screen.getByRole('link', { name: 'Feed' }))
    await userEvent.click(await screen.findByRole('link', { name: 'אני עוקב' }))
    expect(await screen.findByText('עוד לא עקבת אחרי אף אחד. אפשר לעקוב מהפרופיל של חבר.')).toBeInTheDocument()
  })

  test('following someone who has no posts: "עוד אין פוסטים."', async () => {
    server.setFollows([{ followerId: 'u1', followingId: 'u4' }])
    renderAt('/?view=following')
    expect(await screen.findByText('עוד אין פוסטים.')).toBeInTheDocument()
  })

  test('the tab is in the address: opening it shows "אני עוקב"', async () => {
    renderAt('/?view=following')
    await screen.findAllByRole('article')
    expect(tabs().getByRole('link', { name: 'אני עוקב' })).toHaveAttribute('aria-current', 'page')
  })
})
