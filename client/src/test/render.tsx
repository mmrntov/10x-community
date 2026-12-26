import { render } from '@testing-library/react'
import { MemoryRouter, useNavigate } from 'react-router'
import App from '../App'

/** Renders the whole app at an address, as if the user opened it. */
export function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
      <BackButton />
    </MemoryRouter>,
  )
}

/** Stands in for the browser's back button, which tests cannot press. */
function BackButton() {
  const navigate = useNavigate()
  return <button onClick={() => navigate(-1)}>browser back</button>
}
