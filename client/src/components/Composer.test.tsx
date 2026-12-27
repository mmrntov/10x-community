import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test } from 'vitest'
import { requests, server } from '../test/fixtures'
import { renderAt } from '../test/render'

const box = () => screen.getByRole('textbox', { name: 'פוסט חדש' })
const publish = () => userEvent.click(screen.getByRole('button', { name: 'פרסום' }))
const openFeed = async () => {
  renderAt('/')
  await screen.findAllByRole('article')
}

describe('writing a post', () => {
  test('a new post is saved on the server and appears first, by the current user', async () => {
    await openFeed()
    await userEvent.type(box(), 'הפוסט החדש שלי')
    await publish()
    expect(await screen.findAllByRole('article')).toHaveLength(13)
    const first = screen.getAllByRole('article')[0]
    expect(first).toHaveTextContent('הפוסט החדש שלי')
    expect(first).toHaveTextContent('דנה לוי')
    expect(first).toHaveTextContent('עכשיו')
    expect(box()).toHaveValue('')
    expect(requests).toContain('POST /api/posts')
  })

  test.each([['empty', ''], ['spaces and empty lines', '   \n  ']])('a %s post is not sent', async (_, text) => {
    await openFeed()
    if (text) await userEvent.type(box(), text)
    await publish()
    expect(screen.getByRole('alert')).toHaveTextContent('צריך לכתוב משהו.')
    expect(screen.getAllByRole('article')).toHaveLength(12)
    expect(requests).not.toContain('POST /api/posts')
  })

  test("the server's message shows, and the text stays in the box", async () => {
    await openFeed()
    server.failNext('POST', /^\/api\/posts$/, { status: 400, body: { error: { code: 'validation', message: 'אפשר לכתוב עד 2,000 תווים.' } } })
    await userEvent.type(box(), 'טקסט שנשאר')
    await publish()
    expect(await screen.findByText('אפשר לכתוב עד 2,000 תווים.')).toBeInTheDocument()
    expect(box()).toHaveValue('טקסט שנשאר')
    expect(box()).toHaveFocus()
  })

  test('no answer from the server: a general message, and the text stays', async () => {
    await openFeed()
    server.goDown()
    await userEvent.type(box(), 'עדיין כאן')
    await publish()
    expect(await screen.findByText('משהו השתבש. נסה שוב.')).toBeInTheDocument()
    expect(box()).toHaveValue('עדיין כאן')
  })

  test('two new posts in a row: the latest is first', async () => {
    await openFeed()
    await userEvent.type(box(), 'ראשון')
    await publish()
    await screen.findByText('ראשון')
    await userEvent.type(box(), 'שני')
    await publish()
    await screen.findByText('שני')
    const cards = screen.getAllByRole('article')
    expect(cards[0]).toHaveTextContent('שני')
    expect(cards[1]).toHaveTextContent('ראשון')
  })

  test('after an error the cursor goes back to the box', async () => {
    await openFeed()
    await publish()
    expect(box()).toHaveFocus()
    expect(box()).toHaveAttribute('aria-invalid', 'true')
  })

  test('accepts at most 2,000 characters and shows a counter', async () => {
    await openFeed()
    await userEvent.click(box())
    await userEvent.paste('א'.repeat(2100))
    expect(box()).toHaveValue('א'.repeat(2000))
    expect(screen.getByText('2000 / 2000')).toBeInTheDocument()
  })

  test('the new post shows on my profile too, loaded from the server', async () => {
    await openFeed()
    await userEvent.type(box(), 'גם בפרופיל')
    await publish()
    await screen.findByText('גם בפרופיל')
    await userEvent.click(screen.getByRole('link', { name: 'הפרופיל שלי' }))
    await screen.findByRole('heading', { level: 1, name: 'דנה לוי' })
    expect(screen.getAllByRole('article')[0]).toHaveTextContent('גם בפרופיל')
  })
})

describe('liking', () => {
  test('a click adds a like at once, a second click takes it back', async () => {
    await openFeed()
    const card = screen.getAllByRole('article')[5]
    const button = within(card).getByRole('button', { name: /^לייק לפוסט/ })
    // Looked up each time: with likes, the count becomes a button that opens the list (specs/extras.md).
    const count = () => within(card).getByTestId('like-count')
    expect(count()).toHaveTextContent('0 לייקים')
    await userEvent.click(button)
    expect(count()).toHaveTextContent('לייק אחד')
    expect(button).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(button)
    expect(count()).toHaveTextContent('0 לייקים')
    expect(button).toHaveAttribute('aria-pressed', 'false')
    expect(requests).toEqual(expect.arrayContaining(['PUT /api/posts/p6/like', 'DELETE /api/posts/p6/like']))
  })

  test('the count changes before the server answers', async () => {
    await openFeed()
    const card = screen.getAllByRole('article')[5]
    const release = server.hold()
    await userEvent.click(within(card).getByRole('button', { name: /^לייק לפוסט/ }))
    expect(within(card).getByTestId('like-count')).toHaveTextContent('לייק אחד')
    release()
    await waitFor(() => expect(within(card).getByRole('button', { name: /^לייק לפוסט/ })).toHaveAttribute('aria-pressed', 'true'))
    expect(within(card).getByTestId('like-count')).toHaveTextContent('לייק אחד')
  })

  test('if the server fails, the like goes back and a message shows', async () => {
    await openFeed()
    const card = screen.getAllByRole('article')[5]
    server.failNext('PUT', /\/like$/)
    await userEvent.click(within(card).getByRole('button', { name: /^לייק לפוסט/ }))
    expect(await within(card).findByRole('alert')).toHaveTextContent('משהו השתבש. נסה שוב.')
    expect(within(card).getByTestId('like-count')).toHaveTextContent('0 לייקים')
    expect(within(card).getByRole('button', { name: /^לייק לפוסט/ })).toHaveAttribute('aria-pressed', 'false')
  })

  test('a like made on the feed is saved: the post screen shows it', async () => {
    await openFeed()
    const card = screen.getAllByRole('article')[5]
    await userEvent.click(within(card).getByRole('button', { name: /^לייק לפוסט/ }))
    await userEvent.click(within(card).getByTestId('comment-count'))
    await screen.findByRole('heading', { name: /פוסט של/ })
    expect(screen.getByRole('article')).toHaveTextContent('לייק אחד')
  })
})
