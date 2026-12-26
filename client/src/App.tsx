import { Route, Routes } from 'react-router'
import { Layout } from './components/Layout'
import { FeedPage } from './pages/FeedPage'
import { NotFound } from './pages/NotFound'
import { PostPage } from './pages/PostPage'
import { ProfilePage } from './pages/ProfilePage'

/** The screens and their addresses (specs/stage-1.md). */
export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<FeedPage />} />
        <Route path="posts/:id" element={<PostPage />} />
        <Route path="users/:id" element={<ProfilePage />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
