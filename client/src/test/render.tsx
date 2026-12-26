import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import App from '../App'
import { BackButton } from './BackButton'

/** Renders the whole app at an address, as if the user opened it. */
export function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
      <BackButton />
    </MemoryRouter>,
  )
}
