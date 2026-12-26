import { useNavigate } from 'react-router'

/** Stands in for the browser's back button, which tests cannot press. */
export function BackButton() {
  const navigate = useNavigate()
  return <button onClick={() => navigate(-1)}>browser back</button>
}
