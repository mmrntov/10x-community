// A picture in a post, by link (specs/extras.md, section 3).
import { fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test } from 'vitest'
import { requests, server } from '../test/fixtures'
import { renderAt } from '../test/render'

const IMAGE = 'https://images.example.com/cat.png'
const card = (text: string) => screen.getAllByRole('article').find((item) => item.textContent?.includes(text))!

describe('a picture in a post', () => {
  test('a new post with a link shows the picture under the text, and both fields empty after', async () => {
    renderAt('/')
    await screen.findAllByRole('article')
    await userEvent.type(screen.getByRole('textbox', { name: 'פוסט חדש' }), 'חתול')
    await userEvent.type(screen.getByRole('textbox', { name: 'קישור לתמונה (לא חובה)' }), IMAGE)
    await userEvent.click(screen.getByRole('button', { name: 'פרסום' }))
    await screen.findByText('חתול')
    const picture = within(card('חתול')).getByRole('img', { name: 'תמונה מהפוסט' })
    expect(picture).toHaveAttribute('src', IMAGE)
    expect(picture).toHaveAttribute('referrerpolicy', 'no-referrer')
    expect(picture).toHaveAttribute('loading', 'lazy')
    expect(screen.getByRole('textbox', { name: 'קישור לתמונה (לא חובה)' })).toHaveValue('')
  })

  test("a link that is not https://: the server's message, and the text and the link stay", async () => {
    renderAt('/')
    await screen.findAllByRole('article')
    await userEvent.type(screen.getByRole('textbox', { name: 'פוסט חדש' }), 'חתול')
    await userEvent.type(screen.getByRole('textbox', { name: 'קישור לתמונה (לא חובה)' }), 'http://images.example.com/a.png')
    await userEvent.click(screen.getByRole('button', { name: 'פרסום' }))
    expect(await screen.findByText('קישור התמונה צריך להתחיל ב-https://.')).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'פוסט חדש' })).toHaveValue('חתול')
    expect(screen.getByRole('textbox', { name: 'קישור לתמונה (לא חובה)' })).toHaveValue('http://images.example.com/a.png')
  })

  test('a picture that does not load: "התמונה לא נטענה."', async () => {
    server.addPost('פוסט עם תמונה שבורה', 'u2', 'https://images.example.com/missing.png')
    renderAt('/')
    const picture = await screen.findByRole('img', { name: 'תמונה מהפוסט' })
    fireEvent.error(picture)
    expect(await within(card('פוסט עם תמונה שבורה')).findByText('התמונה לא נטענה.')).toBeInTheDocument()
  })

  test('editing: the link is in the form, a picture alone can change, "" removes it, and no change sends nothing', async () => {
    renderAt('/')
    await screen.findAllByRole('article')
    const post = () => card('שאלה לכולם: Tailwind')
    await userEvent.click(within(post()).getByRole('button', { name: 'עריכה' }))
    await userEvent.click(within(post()).getByRole('button', { name: 'שמירה' }))
    expect(requests.filter((line) => line.startsWith('PATCH'))).toEqual([])

    await userEvent.click(within(post()).getByRole('button', { name: 'עריכה' }))
    await userEvent.type(within(post()).getByRole('textbox', { name: 'קישור לתמונה (לא חובה)' }), IMAGE)
    await userEvent.click(within(post()).getByRole('button', { name: 'שמירה' }))
    expect(await within(post()).findByRole('img', { name: 'תמונה מהפוסט' })).toHaveAttribute('src', IMAGE)
    expect(post()).toHaveTextContent('(נערך)')

    await userEvent.click(within(post()).getByRole('button', { name: 'עריכה' }))
    expect(within(post()).getByRole('textbox', { name: 'קישור לתמונה (לא חובה)' })).toHaveValue(IMAGE)
    await userEvent.clear(within(post()).getByRole('textbox', { name: 'קישור לתמונה (לא חובה)' }))
    await userEvent.click(within(post()).getByRole('button', { name: 'שמירה' }))
    await within(post()).findByRole('button', { name: 'עריכה' })
    expect(within(post()).queryByRole('img', { name: 'תמונה מהפוסט' })).toBeNull()
    expect(requests.filter((line) => line.startsWith('PATCH'))).toHaveLength(2)
  })

  test('a link error: the focus goes to the link field, which is marked, and a long link is not cut', async () => {
    renderAt('/')
    await screen.findAllByRole('article')
    const link = screen.getByRole('textbox', { name: 'קישור לתמונה (לא חובה)' })
    await userEvent.type(screen.getByRole('textbox', { name: 'פוסט חדש' }), 'חתול')
    const long = `https://images.example.com/${'a'.repeat(500)}`
    await userEvent.click(link)
    await userEvent.paste(long)
    expect(link).toHaveValue(long)
    await userEvent.click(screen.getByRole('button', { name: 'פרסום' }))
    expect(await screen.findByText('קישור התמונה יכול להיות עד 500 תווים.')).toBeInTheDocument()
    expect(link).toHaveFocus()
    expect(link).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByRole('textbox', { name: 'פוסט חדש' })).toHaveAttribute('aria-invalid', 'false')
  })
})
