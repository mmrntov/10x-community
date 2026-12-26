import { Route, Routes } from 'react-router'
import { MeProvider } from './api/me'
import { Layout } from './components/Layout'
import { FeedPage } from './pages/FeedPage'
import { NotFound } from './pages/NotFound'
import { PostPage } from './pages/PostPage'
import { ProfilePage } from './pages/ProfilePage'

/** The screens and their addresses (specs/stage-1.md). The current user is loaded once, for the navigation. */
export default function App() {
  return (
    <MeProvider>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<FeedPage />} />
          <Route path="posts/:id" element={<PostPage />} />
          <Route path="users/:id" element={<ProfilePage />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </MeProvider>
  )
}
