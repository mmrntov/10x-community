import { useState } from 'react'

/**
 * A post's picture, from its link (specs/extras.md, section 3). The whole picture shows, never cut.
 * No referrer: the picture's site does not learn which page of ours it was shown on.
 */
export function PostImage({ url }: { url: string }) {
  const [failed, setFailed] = useState<string | null>(null)
  // A new link (after an edit) gets a new try.
  if (failed === url) return <p className="mt-3 rounded-lg bg-paper px-3 py-6 text-center text-sm text-muted">התמונה לא נטענה.</p>
  return (
    <img src={url} alt="תמונה מהפוסט" loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(url)}
      className="mt-3 max-h-[480px] w-full rounded-lg bg-paper object-contain" />
  )
}
