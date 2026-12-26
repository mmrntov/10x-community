import { screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { server } from '../test/fixtures'
import { renderAt } from '../test/render'

describe('profile screen', () => {
  test("shows the user's details and posts, newest first", async () => {
    renderAt('/users/u1')
    expect(await screen.findByRole('heading', { level: 1, name: 'דנה לוי' })).toBeInTheDocument()
    expect(screen.getByText('מפתחת Frontend, לומדת לבנות עם AI.')).toBeInTheDocument()
    expect(screen.getByTestId('post-count')).toHaveTextContent('3 פוסטים')
    const cards = screen.getAllByRole('article')
    expect(cards).toHaveLength(3)
    expect(cards[0]).toHaveTextContent('שלושה דברים שלמדתי השבוע')
    expect(cards[2]).toHaveTextContent('שלום לכולם, אני דנה')
  })

  test('a user without posts', async () => {
    renderAt('/users/u4')
    expect(await screen.findByTestId('post-count')).toHaveTextContent('0 פוסטים')
    expect(screen.getByText('עוד אין פוסטים.')).toBeInTheDocument()
    expect(screen.queryAllByRole('article')).toHaveLength(0)
  })

  test('a user without a photo or a bio', async () => {
    renderAt('/users/u3')
    const profile = (await screen.findByRole('heading', { level: 1 })).closest('section')!
    expect(profile.querySelector('[data-testid="avatar-letter"]')).toHaveTextContent('N')
    expect(screen.queryByTestId('bio')).toBeNull()
  })

  test('from a profile you can reach a post', async () => {
    renderAt('/users/u2')
    expect((await screen.findAllByRole('link', { name: /תגובות|תגובה אחת/ }))[0]).toHaveAttribute('href', '/posts/p1')
  })

  test('a server error shows the error message', async () => {
    server.failNext('GET', /^\/api\/users\/u2$/)
    renderAt('/users/u2')
    expect(await screen.findByText('לא הצלחנו לטעון. בדקו שהשרת פועל.')).toBeInTheDocument()
  })
})
