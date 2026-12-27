// Branch 7 of stage 2: edit and delete a post, comments, and "טעינת פוסטים נוספים" (specs/stage-2.md).
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test } from 'vitest'
import { requests, server } from '../test/fixtures'
import { renderAt } from '../test/render'

const card = (text: string) => screen.getAllByRole('article').find((item) => item.textContent?.includes(text))!
const button = (scope: HTMLElement, name: string) => within(scope).getByRole('button', { name })
const comments = () => within(screen.getByRole('region', { name: 'תגובות' }))

async function openFeed() {
  renderAt('/')
  await screen.findAllByRole('article')
}

describe('editing a post', () => {
  test('only my posts have "עריכה" and "מחיקה"', async () => {
    await openFeed()
    expect(within(card('שאלה לכולם: Tailwind')).getByRole('button', { name: 'עריכה' })).toBeInTheDocument()
    expect(within(card('סיימתי היום את התרגיל')).queryByRole('button', { name: 'עריכה' })).toBeNull()
    expect(within(card('סיימתי היום את התרגיל')).queryByRole('button', { name: 'מחיקה' })).toBeNull()
  })

  test('save: the new text shows with "(נערך)", and it is saved on the server', async () => {
    await openFeed()
    const post = card('שאלה לכולם: Tailwind')
    expect(post).not.toHaveTextContent('(נערך)')
    await userEvent.click(button(post, 'עריכה'))
    const box = within(post).getByRole('textbox', { name: 'עריכת הפוסט' })
    expect(box).toHaveValue('שאלה לכולם: Tailwind או CSS רגיל?')
    await userEvent.clear(box)
    await userEvent.type(box, 'Tailwind, החלטתי.')
    await userEvent.click(button(post, 'שמירה'))
    expect(await within(post).findByText('Tailwind, החלטתי.')).toBeInTheDocument()
    expect(post).toHaveTextContent('(נערך)')
    expect(button(post, 'עריכה')).toHaveFocus()
    expect(requests).toContain('PATCH /api/posts/p8')
    await userEvent.click(within(post).getByTestId('comment-count'))
    expect(await screen.findByText('Tailwind, החלטתי.')).toBeInTheDocument()
  })

  test('cancel keeps the old text', async () => {
    await openFeed()
    const post = card('שאלה לכולם: Tailwind')
    await userEvent.click(button(post, 'עריכה'))
    await userEvent.type(within(post).getByRole('textbox', { name: 'עריכת הפוסט' }), ' שינוי')
    await userEvent.click(button(post, 'ביטול'))
    expect(post).toHaveTextContent('שאלה לכולם: Tailwind או CSS רגיל?')
    expect(within(post).queryByRole('textbox')).toBeNull()
    expect(requests.some((line) => line.startsWith('PATCH'))).toBe(false)
  })

  test('empty text: a message, and the box stays open', async () => {
    await openFeed()
    const post = card('שאלה לכולם: Tailwind')
    await userEvent.click(button(post, 'עריכה'))
    await userEvent.clear(within(post).getByRole('textbox', { name: 'עריכת הפוסט' }))
    await userEvent.click(button(post, 'שמירה'))
    expect(within(post).getByRole('alert')).toHaveTextContent('צריך לכתוב משהו.')
    expect(within(post).getByRole('textbox', { name: 'עריכת הפוסט' })).toHaveFocus()
  })

  test("a server error: the server's message, and the text stays", async () => {
    await openFeed()
    const post = card('שאלה לכולם: Tailwind')
    server.failNext('PATCH', /\/posts\/p8$/, { status: 403, body: { error: { code: 'forbidden', message: 'אין לך הרשאה לעשות את זה.' } } })
    await userEvent.click(button(post, 'עריכה'))
    await userEvent.type(within(post).getByRole('textbox', { name: 'עריכת הפוסט' }), '!')
    await userEvent.click(button(post, 'שמירה'))
    expect(await within(post).findByText('אין לך הרשאה לעשות את זה.')).toBeInTheDocument()
    expect(within(post).getByRole('textbox', { name: 'עריכת הפוסט' })).toHaveValue('שאלה לכולם: Tailwind או CSS רגיל?!')
  })
})

describe('editing: small things', () => {
  test('saving the same text sends nothing and adds no "(נערך)"', async () => {
    await openFeed()
    const post = card('שאלה לכולם: Tailwind')
    await userEvent.click(button(post, 'עריכה'))
    await userEvent.click(button(post, 'שמירה'))
    expect(within(post).queryByRole('textbox')).toBeNull()
    expect(post).not.toHaveTextContent('(נערך)')
    expect(requests.some((line) => line.startsWith('PATCH'))).toBe(false)
  })

  test('the focus goes back to "עריכה" after cancel, and to "ביטול" in the delete question', async () => {
    await openFeed()
    const post = card('שאלה לכולם: Tailwind')
    await userEvent.click(button(post, 'עריכה'))
    expect(within(post).getByRole('textbox', { name: 'עריכת הפוסט' })).toHaveFocus()
    await userEvent.click(button(post, 'ביטול'))
    expect(button(post, 'עריכה')).toHaveFocus()
    await userEvent.click(button(post, 'מחיקה'))
    expect(button(post, 'ביטול')).toHaveFocus()
  })
})

describe('deleting a post', () => {
  test('asks first; "ביטול" keeps the post', async () => {
    await openFeed()
    const post = card('שאלה לכולם: Tailwind')
    await userEvent.click(button(post, 'מחיקה'))
    expect(within(post).getByText('למחוק את הפוסט? גם התגובות והלייקים שלו יימחקו.')).toBeInTheDocument()
    await userEvent.click(button(post, 'ביטול'))
    expect(screen.getAllByRole('article')).toHaveLength(12)
    expect(requests.some((line) => line.startsWith('DELETE /api/posts/p8'))).toBe(false)
  })

  test('"מחיקה" in the question deletes it from the feed', async () => {
    await openFeed()
    const post = card('שאלה לכולם: Tailwind')
    await userEvent.click(button(post, 'מחיקה'))
    await userEvent.click(within(within(post).getByRole('group', { name: 'אישור מחיקה' })).getByRole('button', { name: 'מחיקה' }))
    await waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(11))
    expect(screen.queryByText('שאלה לכולם: Tailwind או CSS רגיל?')).toBeNull()
    expect(screen.getByRole('status')).toHaveTextContent('הפוסט נמחק.')
  })

  test('on the post screen, after deleting it goes back to the feed', async () => {
    renderAt('/posts/p5')
    const post = await screen.findByRole('article')
    await userEvent.click(button(post, 'מחיקה'))
    await userEvent.click(within(within(post).getByRole('group')).getByRole('button', { name: 'מחיקה' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Feed' })).toBeInTheDocument()
    await screen.findAllByRole('article')
    expect(screen.queryByText(/שלושה דברים שלמדתי/)).toBeNull()
    // The deleted post is replaced in the history, so "back" does not open a missing page.
    await userEvent.click(screen.getByRole('button', { name: 'browser back' }))
    expect(screen.queryByRole('heading', { name: 'העמוד לא נמצא' })).toBeNull()
  })

  test('on my profile, the post count goes down', async () => {
    renderAt('/users/u1')
    expect(await screen.findByTestId('post-count')).toHaveTextContent('3 פוסטים')
    const post = card('שלום לכולם')
    await userEvent.click(button(post, 'מחיקה'))
    await userEvent.click(within(within(post).getByRole('group')).getByRole('button', { name: 'מחיקה' }))
    await waitFor(() => expect(screen.getByTestId('post-count')).toHaveTextContent('2 פוסטים'))
  })

  test('a failed delete shows the message and keeps the post', async () => {
    await openFeed()
    const post = card('שאלה לכולם: Tailwind')
    server.failNext('DELETE', /\/posts\/p8$/)
    await userEvent.click(button(post, 'מחיקה'))
    await userEvent.click(within(within(post).getByRole('group')).getByRole('button', { name: 'מחיקה' }))
    const question = within(post).getByRole('group', { name: 'אישור מחיקה' })
    expect(await within(question).findByRole('alert')).toHaveTextContent('משהו השתבש. נסה שוב.')
    await waitFor(() => expect(within(question).getByRole('button', { name: 'מחיקה' })).toHaveFocus())
    expect(screen.getAllByRole('article')).toHaveLength(12)
  })
})

describe('comments', () => {
  test('a new comment appears last, and the count goes up', async () => {
    renderAt('/posts/p2')
    await screen.findByRole('region', { name: 'תגובות' })
    expect(within(screen.getByRole('article')).getByTestId('comment-count')).toHaveTextContent('2 תגובות')
    await userEvent.type(screen.getByRole('textbox', { name: 'תגובה חדשה' }), '  תגובה שלי  ')
    await userEvent.click(screen.getByRole('button', { name: 'שליחה' }))
    const items = await waitFor(() => {
      const list = comments().getAllByRole('listitem')
      expect(list).toHaveLength(3)
      return list
    })
    expect(items[2]).toHaveTextContent('תגובה שלי')
    expect(items[2]).toHaveTextContent('דנה לוי')
    expect(screen.getByRole('textbox', { name: 'תגובה חדשה' })).toHaveValue('')
    expect(within(screen.getByRole('article')).getByTestId('comment-count')).toHaveTextContent('3 תגובות')
  })

  test('the first comment replaces "עוד אין תגובות."', async () => {
    renderAt('/posts/p6')
    await screen.findByText('עוד אין תגובות.')
    await userEvent.type(screen.getByRole('textbox', { name: 'תגובה חדשה' }), 'ראשונה')
    await userEvent.click(screen.getByRole('button', { name: 'שליחה' }))
    expect(await comments().findByText('ראשונה')).toBeInTheDocument()
    expect(screen.queryByText('עוד אין תגובות.')).toBeNull()
  })

  test('an empty comment is not sent', async () => {
    renderAt('/posts/p2')
    await screen.findByRole('region', { name: 'תגובות' })
    await userEvent.click(screen.getByRole('button', { name: 'שליחה' }))
    expect(screen.getByText('צריך לכתוב משהו.')).toBeInTheDocument()
    expect(requests.some((line) => line.startsWith('POST'))).toBe(false)
  })

  test("a server error: the server's message, and the text stays", async () => {
    renderAt('/posts/p2')
    await screen.findByRole('region', { name: 'תגובות' })
    server.failNext('POST', /\/comments$/, { status: 400, body: { error: { code: 'validation', message: 'אפשר לכתוב עד 1,000 תווים.' } } })
    await userEvent.type(screen.getByRole('textbox', { name: 'תגובה חדשה' }), 'נשארת')
    await userEvent.click(screen.getByRole('button', { name: 'שליחה' }))
    expect(await screen.findByText('אפשר לכתוב עד 1,000 תווים.')).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'תגובה חדשה' })).toHaveValue('נשארת')
  })

  test('the box takes at most 1,000 characters', async () => {
    renderAt('/posts/p2')
    await screen.findByRole('region', { name: 'תגובות' })
    await userEvent.click(screen.getByRole('textbox', { name: 'תגובה חדשה' }))
    await userEvent.paste('א'.repeat(1100))
    expect(screen.getByRole('textbox', { name: 'תגובה חדשה' })).toHaveValue('א'.repeat(1000))
  })
})

describe('deleting a comment (bonus)', () => {
  test("on someone else's post: only my own comment has a delete button", async () => {
    renderAt('/posts/p1')
    const list = await within(await screen.findByRole('region', { name: 'תגובות' })).findAllByRole('listitem')
    const deletable = list.filter((item) => within(item).queryByRole('button', { name: /^מחיקה: התגובה/ }))
    expect(deletable.map((item) => item.textContent)).toEqual([
      expect.stringContaining('כן! הוא מצא אצלי בדיקה'),
      expect.stringContaining('תודה, אנסה.'),
    ])
  })

  test("on my post: every comment has one, also someone else's, and it is removed", async () => {
    renderAt('/posts/p5')
    await screen.findByRole('region', { name: 'תגובות' })
    await userEvent.click(comments().getByRole('button', { name: 'מחיקה: התגובה של מיכל אברהם' }))
    expect(await screen.findByText('עוד אין תגובות.')).toBeInTheDocument()
    expect(within(screen.getByRole('article')).getByTestId('comment-count')).toHaveTextContent('0 תגובות')
    expect(requests).toContain('DELETE /api/comments/c10')
  })

  test('a failed delete shows the message and keeps the comment', async () => {
    renderAt('/posts/p5')
    await screen.findByRole('region', { name: 'תגובות' })
    server.failNext('DELETE', /\/comments\//)
    await userEvent.click(comments().getByRole('button', { name: /^מחיקה: התגובה/ }))
    const item = comments().getAllByRole('listitem')[0]
    expect(await within(item).findByRole('alert')).toHaveTextContent('משהו השתבש. נסה שוב.')
    expect(comments().getAllByRole('listitem')).toHaveLength(1)
  })
})

describe('"טעינת פוסטים נוספים"', () => {
  const more = () => screen.queryByRole('button', { name: 'טעינת פוסטים נוספים' })

  test('the feed shows 20, then the rest, and the button goes away after the last page', async () => {
    server.addOldPosts(15)
    await openFeed()
    expect(screen.getAllByRole('article')).toHaveLength(20)
    await userEvent.click(more()!)
    await waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(27))
    expect(more()).toBeNull()
    const texts = screen.getAllByRole('article').map((item) => item.textContent)
    expect(new Set(texts).size).toBe(27)
  })

  test('after deleting every loaded post, the button stays while there are more pages', async () => {
    server.addOldPosts(20, 'u1')
    renderAt('/users/u1')
    await screen.findByTestId('post-count')
    for (const post of screen.getAllByRole('article')) {
      await userEvent.click(button(post, 'מחיקה'))
      await userEvent.click(within(within(post).getByRole('group')).getByRole('button', { name: 'מחיקה' }))
      await waitFor(() => expect(post).not.toBeInTheDocument())
    }
    expect(screen.queryByText('עוד אין פוסטים.')).toBeNull()
    await userEvent.click(more()!)
    await waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(3))
  })

  test('no button when everything fits on one page', async () => {
    await openFeed()
    expect(more()).toBeNull()
  })

  test('a profile pages the same way', async () => {
    server.addOldPosts(20)
    renderAt('/users/u5')
    await screen.findByTestId('post-count')
    expect(screen.getAllByRole('article')).toHaveLength(20)
    await userEvent.click(more()!)
    await waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(23))
    expect(more()).toBeNull()
  })

  test('a failed page shows a message, and the button stays to try again', async () => {
    server.addOldPosts(15)
    await openFeed()
    server.failNext('GET', /^\/api\/posts$/)
    await userEvent.click(more()!)
    expect(await screen.findByText('משהו השתבש. נסה שוב.')).toBeInTheDocument()
    expect(screen.getAllByRole('article')).toHaveLength(20)
    await userEvent.click(more()!)
    await waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(27))
  })
})
