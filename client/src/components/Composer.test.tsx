import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test } from 'vitest'
import { renderAt } from '../test/render'

const box = () => screen.getByRole('textbox', { name: 'פוסט חדש' })
const publish = () => userEvent.click(screen.getByRole('button', { name: 'פרסום' }))

describe('writing a post (criterion 13)', () => {
  test('a new post appears first, by the current user', async () => {
    renderAt('/')
    await userEvent.type(box(), 'הפוסט החדש שלי')
    await publish()
    const first = screen.getAllByRole('article')[0]
    expect(first).toHaveTextContent('הפוסט החדש שלי')
    expect(first).toHaveTextContent('דנה לוי')
    expect(first).toHaveTextContent('עכשיו')
    expect(screen.getAllByRole('article')).toHaveLength(13)
    expect(box()).toHaveValue('')
  })

  test.each([['empty', ''], ['spaces and empty lines', '   \n  ']])('a %s post is not created', async (_, text) => {
    renderAt('/')
    if (text) await userEvent.type(box(), text)
    await publish()
    expect(screen.getByRole('alert')).toHaveTextContent('צריך לכתוב משהו.')
    expect(screen.getAllByRole('article')).toHaveLength(12)
  })

  test('accepts at most 2,000 characters and shows a counter', async () => {
    renderAt('/')
    await userEvent.click(box())
    await userEvent.paste('א'.repeat(2100))
    expect(box()).toHaveValue('א'.repeat(2000))
    expect(screen.getByText('2000 / 2000')).toBeInTheDocument()
  })

  test('the new post shows on my profile too', async () => {
    renderAt('/')
    await userEvent.type(box(), 'גם בפרופיל')
    await publish()
    await userEvent.click(screen.getByRole('link', { name: 'הפרופיל שלי' }))
    expect(screen.getAllByRole('article')[0]).toHaveTextContent('גם בפרופיל')
  })
})

describe('liking (criterion 14)', () => {
  test('one click adds a like, a second click takes it back', async () => {
    renderAt('/')
    const card = screen.getAllByRole('article')[5]
    const button = within(card).getByRole('button', { name: /^לייק לפוסט/ })
    const count = within(card).getByTestId('like-count')
    expect(count).toHaveTextContent('0 לייקים')
    await userEvent.click(button)
    expect(count).toHaveTextContent('לייק אחד')
    expect(button).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(button)
    expect(count).toHaveTextContent('0 לייקים')
    expect(button).toHaveAttribute('aria-pressed', 'false')
  })

  test('a like made on the feed shows on the post screen', async () => {
    renderAt('/')
    const card = screen.getAllByRole('article')[5]
    await userEvent.click(within(card).getByRole('button', { name: /^לייק לפוסט/ }))
    await userEvent.click(within(card).getByTestId('comment-count'))
    expect(screen.getByRole('article')).toHaveTextContent('לייק אחד')
  })
})
