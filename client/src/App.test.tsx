import { render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import App from './App'

test('shows the network name', () => {
  render(<App />)
  expect(screen.getByRole('heading', { name: 'רשת 10x' })).toBeInTheDocument()
})
