import { useParams } from 'react-router'
import { getUser } from '../mocks/api'
import { useTitle } from '../useTitle'
import { NotFound } from './NotFound'

export function ProfilePage() {
  const user = getUser(useParams().id ?? '')
  if (!user) return <NotFound />
  return <ProfileTitle name={user.name} />
}

function ProfileTitle({ name }: { name: string }) {
  useTitle(name)
  return <h1 className="text-2xl font-semibold wrap-anywhere"><bdi>{name}</bdi></h1>
}
