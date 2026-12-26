import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test } from 'vitest'
import { renderAt } from './test/render'

describe('addresses and titles', () => {
  test.each([
    ['/', 'Feed', 'Feed | רשת 10x'],
    ['/posts/p1', 'פוסט של', 'פוסט של אלכסנדרה מרים בן־דוד ויינשטיין־רוזנבלום מקריית שמונה העליונה | רשת 10x'],
    ['/users/u3', 'Noam Cohen', 'Noam Cohen | רשת 10x'],
  ])('%s opens its screen', async (path, heading, title) => {
    renderAt(path)
    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent(heading)
    await waitFor(() => expect(document.title).toBe(title))
  })

  test.each(['/xyz', '/posts/nope', '/users/nope'])('%s shows "not found" (server 404)', async (path) => {
    renderAt(path)
    expect(await screen.findByRole('heading', { name: 'העמוד לא נמצא' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'חזרה ל-Feed' })).toHaveAttribute('href', '/')
    await waitFor(() => expect(document.title).toBe('העמוד לא נמצא | רשת 10x'))
  })
})

describe('navigation', () => {
  test('marks the current screen, with my profile from GET /api/me', async () => {
    renderAt('/users/u1')
    await screen.findByRole('heading', { level: 1, name: 'דנה לוי' })
    const nav = screen.getByRole('navigation', { name: 'ניווט ראשי' })
    expect(nav.querySelector('[aria-current="page"]')).toHaveTextContent('הפרופיל שלי')
  })

  test('Feed is marked only on the feed', async () => {
    renderAt('/')
    expect(await screen.findByRole('link', { name: 'הפרופיל שלי' })).not.toHaveAttribute('aria-current')
    expect(screen.getByRole('link', { name: 'Feed' })).toHaveAttribute('aria-current', 'page')
  })
})

describe('browser back', () => {
  test('returns to the previous screen', async () => {
    renderAt('/')
    await userEvent.click(await screen.findByRole('link', { name: 'הפרופיל שלי' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'דנה לוי' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'browser back' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Feed' })).toBeInTheDocument()
  })
})
