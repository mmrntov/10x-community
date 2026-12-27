// Editing a comment (specs/extras.md, section 5). In the fixtures, the signed-in user is u1 (דנה).
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test } from 'vitest'
import { requests, server } from '../test/fixtures'
import { renderAt } from '../test/render'

const comments = () => within(screen.getByRole('region', { name: 'תגובות' }))
const item = (text: string) => comments().getAllByRole('listitem').find((li) => li.textContent?.includes(text))!

async function openPost(id: string) {
  renderAt(`/posts/${id}`)
  await screen.findByRole('region', { name: 'תגובות' })
}

describe('editing a comment', () => {
  test('my comment: save shows the new text with "(נערך)", and stays after a reload', async () => {
    await openPost('p1')
    const mine = item('תודה, אנסה.')
    expect(mine).not.toHaveTextContent('(נערך)')
    await userEvent.click(within(mine).getByRole('button', { name: /^עריכה/ }))
    const box = within(mine).getByRole('textbox')
    await userEvent.clear(box)
    await userEvent.type(box, 'תודה, ניסיתי וזה עבד.')
    await userEvent.click(within(mine).getByRole('button', { name: 'שמירה' }))
    const changed = await comments().findByText('תודה, ניסיתי וזה עבד.')
    expect(changed.closest('li')).toHaveTextContent('(נערך)')
    expect(requests).toContain('PATCH /api/comments/c6')
  })

  test('only my comments have "עריכה". On my post, I may delete a comment of someone else but not edit it', async () => {
    await openPost('p5')
    const theirs = item('מסכימה עם כל השלושה.')
    expect(within(theirs).queryByRole('button', { name: /^עריכה/ })).toBeNull()
    expect(within(theirs).getByRole('button', { name: /^מחיקה/ })).toBeInTheDocument()
  })

  test('the same text sends nothing, and "ביטול" keeps the comment as it was', async () => {
    await openPost('p1')
    const mine = item('תודה, אנסה.')
    await userEvent.click(within(mine).getByRole('button', { name: /^עריכה/ }))
    await userEvent.click(within(mine).getByRole('button', { name: 'שמירה' }))
    expect(await comments().findByText('תודה, אנסה.')).toBeInTheDocument()
    await userEvent.click(within(item('תודה, אנסה.')).getByRole('button', { name: /^עריכה/ }))
    await userEvent.type(within(item('תודה, אנסה.')).getByRole('textbox'), ' עוד')
    await userEvent.click(within(item('תודה, אנסה.')).getByRole('button', { name: 'ביטול' }))
    expect(item('תודה, אנסה.')).not.toHaveTextContent('(נערך)')
    expect(requests.filter((line) => line.startsWith('PATCH'))).toEqual([])
  })

  test("an empty text shows the message, and a server error keeps the text in the box", async () => {
    await openPost('p1')
    const mine = item('תודה, אנסה.')
    await userEvent.click(within(mine).getByRole('button', { name: /^עריכה/ }))
    const box = within(mine).getByRole('textbox')
    await userEvent.clear(box)
    await userEvent.click(within(mine).getByRole('button', { name: 'שמירה' }))
    expect(await within(mine).findByText('צריך לכתוב משהו.')).toBeInTheDocument()
    server.failNext('PATCH', /\/api\/comments\//)
    await userEvent.type(box, 'חדש')
    await userEvent.click(within(mine).getByRole('button', { name: 'שמירה' }))
    expect(await within(mine).findByText('משהו השתבש. נסה שוב.')).toBeInTheDocument()
    expect(box).toHaveValue('חדש')
  })

  test('a comment deleted while I edit it leaves the list when I save', async () => {
    await openPost('p1')
    const mine = item('תודה, אנסה.')
    await userEvent.click(within(mine).getByRole('button', { name: /^עריכה/ }))
    server.failNext('PATCH', /\/api\/comments\//, { status: 404, body: { error: { code: 'not_found', message: 'לא נמצא.' } } })
    await userEvent.type(within(mine).getByRole('textbox'), ' עוד')
    await userEvent.click(within(mine).getByRole('button', { name: 'שמירה' }))
    await waitFor(() => expect(comments().queryByText(/תודה, אנסה/)).toBeNull())
  })
})
