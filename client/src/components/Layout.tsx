import { useState } from 'react'
import { NavLink, Outlet } from 'react-router'
import { useMe } from '../api/meContext'

const icons = {
  feed: 'M4 5h16v5H4zM4 14h16v5H4z',
  profile: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20.5c0-3.7 3.4-6 7.5-6s7.5 2.3 7.5 6',
  members: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c0-3.3 2.9-5.5 6.5-5.5s6.5 2.2 6.5 5.5M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14.8c2 .6 3.5 2.4 3.5 5.2',
  exit: 'M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10',
}

/** The frame of every screen: a header, the page, and a navigation bar (bottom bar on phones). */
export function Layout() {
  const { me, signOut } = useMe()
  const [signingOut, setSigningOut] = useState(false)
  // One sign-out request, however many clicks.
  const exit = () => {
    if (signingOut) return
    setSigningOut(true)
    void signOut()
  }
  const links = [
    { to: '/', label: 'Feed', icon: icons.feed, end: true },
    { to: '/members', label: 'חברים', icon: icons.members, end: true },
    ...(me ? [{ to: `/users/${me.id}`, label: 'הפרופיל שלי', icon: icons.profile, end: false }] : []),
  ]
  return (
    <>
      <header className="bg-brand-dark text-white">
        <div className="mx-auto flex max-w-[640px] items-center px-4">
          <span className="me-auto py-3 text-lg font-semibold text-spark"><bdi dir="ltr">10×</bdi></span>
          <nav aria-label="ניווט ראשי"
            className="fixed inset-x-0 bottom-0 z-10 flex border-t border-white/20 bg-brand-dark pb-[env(safe-area-inset-bottom)] md:static md:border-0 md:pb-0">
            {links.map((link) => (
              <NavLink key={link.to} to={link.to} end={link.end}
                className="flex min-h-14 flex-1 flex-col items-center justify-center gap-1 whitespace-nowrap px-1 text-xs md:px-4 aria-[current=page]:font-semibold aria-[current=page]:text-spark md:min-h-11 md:flex-none md:flex-row md:gap-2 md:text-sm md:hover:underline">
                <svg viewBox="0 0 24 24" aria-hidden className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d={link.icon} />
                </svg>
                {link.label}
              </NavLink>
            ))}
            <button type="button" onClick={exit} disabled={signingOut}
              className="flex min-h-14 flex-1 flex-col items-center justify-center gap-1 whitespace-nowrap px-1 text-xs md:px-4 md:min-h-11 md:flex-none md:flex-row md:gap-2 md:text-sm md:hover:underline">
              <svg viewBox="0 0 24 24" aria-hidden className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d={icons.exit} />
              </svg>
              יציאה
            </button>
          </nav>
        </div>
      </header>
      {/* Bottom padding keeps the end of the page above the phone navigation bar. */}
      <main className="mx-auto max-w-[640px] px-4 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-6 md:pb-10">
        <Outlet />
      </main>
    </>
  )
}
