import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'
import { resetMockData } from '../mocks/api'

afterEach(() => {
  cleanup()
  resetMockData()
})
