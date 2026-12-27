// The members page (specs/extras.md, section 1). In the fixtures, I am u1 (דנה לוי), and I follow u2 at the start.
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test } from 'vitest'
import { requests, server } from '../test/fixtures'
import { renderAt } from '../test/render'
import { shortBio } from '../shortBio'

const rows = () => screen.getAllByRole('listitem')
const row = (name: string) => rows().find((item) => item.textContent?.includes(name))!

describe('members page', () => {
  test('"חברים" in the navigation opens it, with every member by name, Hebrew first', async () => {
    renderAt('/')
    await userEvent.click(await screen.findByRole('link', { name: 'חברים' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'חברי הקורס' })).toBeInTheDocument()
    expect(document.title).toBe('חברי הקורס | רשת 10x')
    const names = rows().map((item) => within(item).getAllByRole('link').at(-1)!.textContent)
    expect(names).toEqual(['אלכסנדרה מרים בן־דוד ויינשטיין־רוזנבלום מקריית שמונה העליונה', 'דנה לוי', 'יוסי מזרחי', 'מיכל אברהם', 'Noam Cohen'])
    expect(within(row('Noam Cohen')).getAllByRole('link')[0]).toHaveAttribute('href', '/users/u3')
  })

  test('no button next to my own name. "מעקב" turns into "מעקב פעיל", and the followed person shows it', async () => {
    renderAt('/members')
    await screen.findByRole('heading', { level: 1, name: 'חברי הקורס' })
    expect(within(row('דנה לוי')).queryByRole('button')).toBeNull()
    expect(within(row('אלכסנדרה')).getByRole('button')).toHaveTextContent('מעקב פעיל')
    const noam = row('Noam Cohen')
    await userEvent.click(within(noam).getByRole('button', { name: 'מעקב: Noam Cohen' }))
    expect(await within(noam).findByRole('button', { name: 'מעקב פעיל: Noam Cohen' })).toBeInTheDocument()
    expect(requests).toContain('PUT /api/users/u3/follow')
    // The personal Feed's empty message uses how many people I follow, so me is loaded again.
    expect(requests.filter((line) => line === 'GET /api/me').length).toBeGreaterThanOrEqual(2)
  })

  test('the description is one short line, and a member without one has none', async () => {
    renderAt('/members')
    await screen.findByRole('heading', { level: 1, name: 'חברי הקורס' })
    expect(row('יוסי מזרחי')).toHaveTextContent('Backend, מסדי נתונים ו-DevOps.')
    expect(row('Noam Cohen').querySelector('p')).toBeNull()
  })

  test('loading, then an error with "ניסיון נוסף"', async () => {
    server.failNext('GET', /^\/api\/users$/)
    renderAt('/members')
    await userEvent.click(await screen.findByRole('button', { name: 'ניסיון נוסף' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'חברי הקורס' })).toBeInTheDocument()
  })
})

describe('shortBio', () => {
  test('the first line only, cut at 80 characters with "…", and an emoji is not cut in half', () => {
    expect(shortBio('שורה ראשונה\nשורה שנייה')).toBe('שורה ראשונה')
    expect(shortBio('א'.repeat(81))).toBe(`${'א'.repeat(80)}…`)
    expect(shortBio(`${'א'.repeat(79)}😀😀`)).toBe(`${'א'.repeat(79)}😀…`)
    expect(shortBio('א'.repeat(80))).toBe('א'.repeat(80))
  })
})
