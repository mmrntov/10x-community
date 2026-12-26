import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test } from 'vitest'
import { renderAt } from './test/render'

describe('addresses and titles (criteria 1, 2, 22)', () => {
  test.each([
    ['/', 'Feed', 'Feed | רשת 10x'],
    ['/posts/p1', 'פוסט של', 'פוסט של אלכסנדרה מרים בן־דוד ויינשטיין־רוזנבלום מקריית שמונה העליונה | רשת 10x'],
    ['/users/u3', 'Noam Cohen', 'Noam Cohen | רשת 10x'],
  ])('%s opens its screen', (path, heading, title) => {
    renderAt(path)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(heading)
    expect(document.title).toBe(title)
  })

  test.each(['/xyz', '/posts/nope', '/users/nope'])('%s shows "not found"', (path) => {
    renderAt(path)
    expect(screen.getByRole('heading', { name: 'העמוד לא נמצא' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'חזרה ל-Feed' })).toHaveAttribute('href', '/')
    expect(document.title).toBe('העמוד לא נמצא | רשת 10x')
  })
})

describe('navigation (criterion 21)', () => {
  test('marks the current screen', () => {
    renderAt('/users/u1')
    const nav = screen.getByRole('navigation', { name: 'ניווט ראשי' })
    expect(nav.querySelector('[aria-current="page"]')).toHaveTextContent('הפרופיל שלי')
  })

  test('Feed is marked only on the feed', () => {
    renderAt('/')
    expect(screen.getByRole('link', { name: 'Feed' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'הפרופיל שלי' })).not.toHaveAttribute('aria-current')
  })
})

describe('browser back (criterion 4)', () => {
  test('returns to the previous screen', async () => {
    renderAt('/')
    await userEvent.click(screen.getByRole('link', { name: 'הפרופיל שלי' }))
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('דנה לוי')
    await userEvent.click(screen.getByRole('button', { name: 'browser back' }))
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Feed')
  })
})
