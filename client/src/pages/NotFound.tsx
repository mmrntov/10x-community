import { Link } from 'react-router'
import { useTitle } from '../useTitle'

export function NotFound() {
  useTitle('העמוד לא נמצא')
  return (
    <div className="py-16 text-center">
      <h1 className="mb-4 text-xl font-semibold">העמוד לא נמצא</h1>
      <Link to="/" className="inline-flex min-h-11 items-center font-medium text-brand underline underline-offset-4">חזרה ל-Feed</Link>
    </div>
  )
}
