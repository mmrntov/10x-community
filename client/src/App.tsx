import { Route, Routes } from 'react-router'
import { MeProvider } from './api/me'
import { GuestOnly, RequireSignIn } from './auth/guards'
import { Layout } from './components/Layout'
import { EditProfilePage } from './pages/EditProfilePage'
import { FeedPage } from './pages/FeedPage'
import { LoginPage } from './pages/LoginPage'
import { MembersPage } from './pages/MembersPage'
import { NotFound } from './pages/NotFound'
import { PostPage } from './pages/PostPage'
import { ProfilePage } from './pages/ProfilePage'
import { RegisterPage } from './pages/RegisterPage'

/** The screens and their addresses (specs/stage-1.md, specs/stage-3.md). Only sign-in and sign-up are open to guests. */
export default function App() {
  return (
    <MeProvider>
      <Routes>
        <Route element={<GuestOnly />}>
          <Route path="login" element={<LoginPage />} />
          <Route path="register" element={<RegisterPage />} />
        </Route>
        <Route element={<RequireSignIn />}>
          <Route element={<Layout />}>
            <Route index element={<FeedPage />} />
            <Route path="posts/:id" element={<PostPage />} />
            <Route path="members" element={<MembersPage />} />
            <Route path="users/:id" element={<ProfilePage />} />
            <Route path="settings/profile" element={<EditProfilePage />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Route>
      </Routes>
    </MeProvider>
  )
}
